// src/api/server.js
import { createServer, Model, Response } from "miragejs";

export function makeServer({ environment = "development" } = {}) {
  let server = createServer({
    environment,
    models: {
      job: Model,
      candidate: Model,
      assessment: Model,
    },

    seeds(server) {
      const roles = [
        { title: "Frontend Engineer", tags: ["React", "Frontend", "Web"] },
        { title: "Backend Engineer", tags: ["Node.js", "Backend", "API"] },
        { title: "Fullstack Developer", tags: ["React", "Node.js", "Fullstack"] },
        { title: "Machine Learning Engineer", tags: ["Python", "ML", "AI"] },
        { title: "Data Scientist", tags: ["Python", "AI", "Data"] },
        { title: "DevOps Engineer", tags: ["AWS", "Docker", "CI/CD"] },
        { title: "Web Developer", tags: ["HTML", "CSS", "JS", "Web"] },
        { title: "Mobile Developer", tags: ["React Native", "Mobile", "App"] },
      ];

      for (let i = 1; i <= 25; i++) {
        const role = roles[(i - 1) % roles.length];
        server.create("job", {
          id: i,
          title: `${role.title} #${i}`,
          slug: `${role.title.toLowerCase().replace(/\s+/g, "-")}-${i}`,
          status: i % 2 === 0 ? "active" : "archived",
          tags: role.tags,
          order: i,
        });
      }

      const stages = ["applied", "screen", "tech", "offer", "hired", "rejected"];
      for (let i = 1; i <= 1000; i++) {
        server.create("candidate", {
          id: i,
          name: `Candidate ${i}`,
          email: `candidate${i}@gmail.com`,
          stage: stages[(i - 1) % stages.length],
          jobId: ((i - 1) % 25) + 1,
        });
      }

      // Create assessments per jobId (3 assessments each)
      for (let jobId = 1; jobId <= 25; jobId++) {
        for (let a = 1; a <= 3; a++) {
          const sections = [
            {
              id: `s_${a}_1`,
              title: `Section ${a}`,
              questions: Array.from({ length: 5 }).map((_, qIndex) => ({
                id: `q_${a}_${qIndex + 1}`,
                text: `Question ${qIndex + 1} for assessment ${a} of job ${jobId}`,
                type: "short-text",
                options: [],
                validation: { required: false, maxLength: null, min: null, max: null, conditional: null },
              })),
            },
          ];

          server.create("assessment", {
            jobId,
            title: `Assessment ${a} for Job ${jobId}`,
            sections,
          });
        }
      }
      // After seeding Mirage in-memory DB, also persist the seeded records into Dexie
      // so that data survives refreshes/deploys (write-through to local IndexedDB).
      (async () => {
        try {
          const jobs = server.schema.jobs.all().models.map((m) => ({ ...m.attrs }));
          const candidates = server.schema.candidates.all().models.map((m) => ({ ...m.attrs }));
          const assessments = server.schema.assessments.all().models.map((m) => ({ ...m.attrs }));

          // clear and bulk put seeded data
          await db.jobs.clear();
          await db.jobs.bulkPut(jobs);

          await db.candidates.clear();
          await db.candidates.bulkPut(candidates);

          await db.assessments.clear();
          // ensure assessments have a unique primary key for Dexie (use jobId if present)
          await db.assessments.bulkPut(assessments.map(a => ({ ...a })));
        } catch (e) {
          console.warn("Failed to persist Mirage seeds to Dexie:", e);
        }
      })();
    },

    routes() {
      // set namespace so client fetch('/api/...') works
      this.namespace = "api";

      // JOBS API (unchanged)
      this.get("/jobs", (schema, req) => {
        let jobs = schema.jobs.all().models;

        const page = Number(req.queryParams.page) || 1;
        const pageSize = Number(req.queryParams.pageSize) || 10;
        const search = req.queryParams.search || "";
        const status = req.queryParams.status || "";

        if (search) {
          jobs = jobs.filter((j) => j.title.toLowerCase().includes(search.toLowerCase()));
        }

        if (status) {
          jobs = jobs.filter((j) => j.status === status);
        }

        jobs = jobs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        const total = jobs.length;
        const start = (page - 1) * pageSize;
        const paged = jobs.slice(start, start + pageSize);

        return { jobs: paged, total };
      });

      this.get("/jobs/:id", (schema, req) => {
        const id = Number(req.params.id);
        const job = schema.jobs.find(id);
        if (!job) return new Response(404, {}, { error: "Job not found" });
        return job.attrs;
      });

      this.post("/jobs", (schema, req) => {
        const attrs = JSON.parse(req.requestBody);
        return schema.jobs.create(attrs).attrs;
      });

      this.patch("/jobs/:id", (schema, req) => {
        const id = Number(req.params.id);
        const job = schema.jobs.find(id);
        if (!job) return new Response(404, {}, { error: "Job not found" });
        return job.update(JSON.parse(req.requestBody)).attrs;
      });

      this.patch("/jobs/:id/reorder", (schema, req) => {
        const id = Number(req.params.id);
        const { fromOrder, toOrder } = JSON.parse(req.requestBody);

        const job = schema.jobs.find(id);
        if (!job) return new Response(404, {}, { error: "Job not found" });

        let jobs = schema.jobs.all().models.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        const movedIndex = jobs.findIndex((j) => j.id === id);
        const [moved] = jobs.splice(movedIndex, 1);
        jobs.splice(toOrder - 1, 0, moved);

        jobs.forEach((j, idx) => j.update({ order: idx + 1 }));

        return { success: true };
      });

      // CANDIDATES API
      this.get("/candidates", (schema, req) => {
        let candidates = schema.candidates.all().models;

        const page = Number(req.queryParams.page) || 1;
        const pageSize = Number(req.queryParams.pageSize) || 10;
        const search = req.queryParams.search || "";
        const stage = req.queryParams.stage || "";
        const jobId = req.queryParams.jobId ? Number(req.queryParams.jobId) : null;

        if (search) {
          candidates = candidates.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
        }
        if (stage) {
          candidates = candidates.filter((c) => c.stage === stage);
        }
        if (jobId) {
          candidates = candidates.filter((c) => c.jobId === jobId);
        }

        const total = candidates.length;
        const start = (page - 1) * pageSize;
        const paged = candidates.slice(start, start + pageSize);

        return { candidates: paged, total };
      });

      this.get("/candidates/:id", (schema, req) => {
        const id = Number(req.params.id);
        const candidate = schema.candidates.find(id);
        if (!candidate) return new Response(404, {}, { error: "Candidate not found" });
        return candidate.attrs;
      });

      this.post("/candidates", (schema, req) => {
        const attrs = JSON.parse(req.requestBody);
        return schema.candidates.create(attrs).attrs;
      });

      this.patch("/candidates/:id", (schema, req) => {
        const id = Number(req.params.id);
        const candidate = schema.candidates.find(id);
        if (!candidate) return new Response(404, {}, { error: "Candidate not found" });
        return candidate.update(JSON.parse(req.requestBody)).attrs;
      });

      // --- ASSESSMENTS API (new) ---
      // GET assessment for a jobId (returns the first assessment for that job)
      this.get("/assessments/:jobId", (schema, req) => {
        const jobId = Number(req.params.jobId);
        const found = schema.assessments.all().models.find(a => Number(a.jobId) === jobId);
        if (!found) {
          return new Response(404, {}, { error: "Assessment not found for jobId " + jobId });
        }
        return found.attrs;
      });

      // CREATE or replace assessment for jobId
      this.post("/assessments/:jobId", (schema, req) => {
        const jobId = Number(req.params.jobId);
        const payload = JSON.parse(req.requestBody);
        // either create or update existing
        const existing = schema.assessments.all().models.find(a => Number(a.jobId) === jobId);
        if (existing) {
          existing.update(payload);
          return existing.attrs;
        } else {
          return schema.assessments.create({ jobId, ...payload }).attrs;
        }
      });

      // PATCH assessment for jobId (partial update)
      this.patch("/assessments/:jobId", (schema, req) => {
        const jobId = Number(req.params.jobId);
        const payload = JSON.parse(req.requestBody);
        const existing = schema.assessments.all().models.find(a => Number(a.jobId) === jobId);
        if (!existing) return new Response(404, {}, { error: "Assessment not found for jobId " + jobId });
        existing.update(payload);
        return existing.attrs;
      });

      // remove namespace fallback (so Mirage won't accidentally try to handle app routes)
      this.passthrough();
    },
  });

  return server;
}
