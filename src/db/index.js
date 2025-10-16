import Dexie from "dexie";

export const db = new Dexie("TalentFlowDB");
db.version(1).stores({
  jobs: "++id,title,status,tags,order",
  candidates: "++id,name,email,stage,jobId",
  assessments: "++jobId,sections,questions"
});
