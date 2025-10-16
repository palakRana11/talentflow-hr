// src/pages/Assessments.jsx
import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchAssessment, saveAssessment } from "../api/assessmentsApi";

const QUESTION_TYPES = ["single-choice","multi-choice","short-text","long-text","numeric","file-upload"];

const DEFAULT_VALIDATION = { required:false, maxLength:null, min:null, max:null, conditional:null };

const createQuestion = () => ({
  id: `q_${Date.now()}`,
  text: "New Question",
  type: "short-text",
  options: ["Option 1"],
  validation: { ...DEFAULT_VALIDATION },
});

const createSection = () => ({ id: `s_${Date.now()}`, title: "New Section", questions: [createQuestion()] });

export default function Assessments() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState(null);
  const [responses, setResponses] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [jobTitle, setJobTitle] = useState("");

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");
      if (!jobId) {
        setError("No jobId provided in URL.");
        setLoading(false);
        return;
      }
      try {
        console.log("Fetching assessment for jobId", jobId);
        const data = await fetchAssessment(jobId);
        // fetch job title for header
        try {
          const jobRes = await fetch(`/api/jobs/${jobId}`);
          if (jobRes.ok) {
            const jobJson = await jobRes.json();
            setJobTitle(jobJson.title || `Job ${jobId}`);
          }
        } catch (e) {
          console.warn("Failed to fetch job title", e);
        }
        setAssessment({ sections: [], ...data });
        console.log("Assessment loaded:", data);
      } catch (err) {
        console.error("Failed to load assessment:", err);
        setError("Failed to load assessment.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [jobId]);

  const handleSave = async () => {
    try {
      await saveAssessment(jobId, assessment);
      alert("Assessment saved!");
    } catch (err) {
      alert("Failed to save assessment.");
      console.error(err);
    }
  };

  // Updated save to navigate back to assessments list after saving
  const handleSaveAndReturn = async () => {
    try {
      setLoading(true);
      const saved = await saveAssessment(jobId, assessment);
      setAssessment(saved);
      navigate("/assessments");
    } catch (err) {
      console.error(err);
      setError("Failed to save assessment");
    } finally {
      setLoading(false);
    }
  };

  const updateField = (path, value) => {
    setAssessment(prev => {
      const newAssessment = JSON.parse(JSON.stringify(prev || { sections: [] }));
      let current = newAssessment;
      for (let i = 0; i < path.length - 1; i++) current = current[path[i]];
      current[path[path.length - 1]] = value;
      return newAssessment;
    });
  };

  const addSection = () => updateField(["sections"], [...(assessment.sections || []), createSection()]);
  const deleteSection = (sectionId) => updateField(["sections"], (assessment.sections || []).filter(s => s.id !== sectionId));
  const addQuestion = (sectionId) => {
    const sectionIndex = (assessment.sections || []).findIndex(s => s.id === sectionId);
    const newQuestions = [...assessment.sections[sectionIndex].questions, createQuestion()];
    updateField(["sections", sectionIndex, "questions"], newQuestions);
  };
  const deleteQuestion = (sectionId, questionId) => {
    const sectionIndex = (assessment.sections || []).findIndex(s => s.id === sectionId);
    const newQuestions = assessment.sections[sectionIndex].questions.filter(q => q.id !== questionId);
    updateField(["sections", sectionIndex, "questions"], newQuestions);
  };

  // Option helpers for choice questions
  const updateOption = (sectionId, questionId, optionIndex, value) => {
    setAssessment((prev) => {
      const sections = (prev.sections || []).map((s) => {
        if (s.id !== sectionId) return s;
        return {
          ...s,
          questions: s.questions.map((q) => {
            if (q.id !== questionId) return q;
            const options = Array.isArray(q.options) ? [...q.options] : [];
            options[optionIndex] = value;
            return { ...q, options };
          }),
        };
      });
      return { ...prev, sections };
    });
  };

  const addOption = (sectionId, questionId) => {
    setAssessment((prev) => {
      const sections = (prev.sections || []).map((s) => {
        if (s.id !== sectionId) return s;
        return {
          ...s,
          questions: s.questions.map((q) => {
            if (q.id !== questionId) return q;
            const options = Array.isArray(q.options) ? [...q.options, `Option ${q.options.length + 1}`] : [`Option 1`];
            return { ...q, options };
          }),
        };
      });
      return { ...prev, sections };
    });
  };

  const removeOption = (sectionId, questionId, optionIndex) => {
    setAssessment((prev) => {
      const sections = (prev.sections || []).map((s) => {
        if (s.id !== sectionId) return s;
        return {
          ...s,
          questions: s.questions.map((q) => {
            if (q.id !== questionId) return q;
            const options = (q.options || []).filter((_, i) => i !== optionIndex);
            return { ...q, options };
          }),
        };
      });
      return { ...prev, sections };
    });
  };

  const handleResponseChange = (qId, value) => setResponses(prev => ({ ...prev, [qId]: value }));

  const validateQuestion = useCallback((q) => {
    const val = responses[q.id];
    const { required, maxLength, min, max, conditional } = q.validation || DEFAULT_VALIDATION;
    if (conditional && responses[conditional.questionId] !== conditional.value) return true; // skip
    if (required && (val === undefined || val === "" || val === false)) return false;
    if (maxLength && typeof val === "string" && val.length > maxLength) return false;
    if (q.type === "numeric") {
      if (min !== null && val < min) return false;
      if (max !== null && val > max) return false;
    }
    return true;
  }, [responses]);

  if (loading) return <div className="p-6">Loading Assessment Builder...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!assessment) return <div className="p-6">No assessment found for this job.</div>;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-semibold">Assessment Builder: {jobTitle || assessment.title || "Untitled"}</h2>
        <div>
          <button onClick={handleSaveAndReturn} className="bg-emerald-700 text-white px-4 py-2 rounded">
            Save Assessment
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border p-4 rounded bg-white">
          {(assessment.sections || []).map((section, sIdx) => (
            <div key={section.id} className="mb-6 border p-4 rounded shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <input
                  type="text"
                  value={section.title}
                  onChange={e => updateField(['sections', sIdx, 'title'], e.target.value)}
                  className="text-lg font-semibold border-b-2 w-full"
                />
                <button onClick={() => deleteSection(section.id)} className="text-red-500 ml-4">Delete Section</button>
              </div>

              {(section.questions || []).map((q, qIdx) => (
                <div key={q.id} className="mb-4 border-t pt-4">
                  <div className="flex justify-between">
                    <label className="font-medium">Question Text</label>
                    <button onClick={() => deleteQuestion(section.id, q.id)} className="text-red-500 text-sm">Delete Q</button>
                  </div>
                  <input
                    type="text"
                    value={q.text}
                    onChange={e => updateField(['sections', sIdx, 'questions', qIdx, 'text'], e.target.value)}
                    className="border rounded px-2 py-1 w-full mb-2"
                  />
                  <select
                    value={q.type}
                    onChange={e => updateField(['sections', sIdx, 'questions', qIdx, 'type'], e.target.value)}
                    className="border rounded px-2 py-1 mb-2"
                  >
                    {QUESTION_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                  </select>

                  <div className="flex gap-4 items-center text-sm mb-2">
                    <label>
                      <input
                        type="checkbox"
                        checked={q.validation?.required}
                        onChange={e => updateField(['sections', sIdx, 'questions', qIdx, 'validation', 'required'], e.target.checked)}
                      /> Required
                    </label>
                    {(q.type === 'short-text' || q.type === 'long-text') && (
                      <label>Max Length:
                        <input
                          type="number"
                          value={q.validation?.maxLength ?? ''}
                          onChange={e => updateField(['sections', sIdx, 'questions', qIdx, 'validation', 'maxLength'], e.target.value ? parseInt(e.target.value) : null)}
                          className="w-20 border rounded px-1"
                        />
                      </label>
                    )}
                    {q.type === 'numeric' && <>
                      <label>Min:
                        <input
                          type="number"
                          value={q.validation?.min ?? ''}
                          onChange={e => updateField(['sections', sIdx, 'questions', qIdx, 'validation', 'min'], e.target.value ? parseInt(e.target.value) : null)}
                          className="w-20 border rounded px-1"
                        />
                      </label>
                      <label>Max:
                        <input
                          type="number"
                          value={q.validation?.max ?? ''}
                          onChange={e => updateField(['sections', sIdx, 'questions', qIdx, 'validation', 'max'], e.target.value ? parseInt(e.target.value) : null)}
                          className="w-20 border rounded px-1"
                        />
                      </label>
                    </>}
                  </div>
                  {/* Options editor for choice questions */}
                  {(q.type === 'single-choice' || q.type === 'multi-choice') && (
                    <div className="mb-2">
                      <label className="font-medium">Options</label>
                      <div className="mt-2 space-y-2">
                        {(q.options || []).map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={opt}
                              onChange={e => updateOption(section.id, q.id, oi, e.target.value)}
                              className="border rounded px-2 py-1 flex-1"
                            />
                            <button onClick={() => removeOption(section.id, q.id, oi)} className="text-red-500">Remove</button>
                          </div>
                        ))}
                        <button onClick={() => addOption(section.id, q.id)} className="text-sm text-emerald-600">+ Add Option</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <button onClick={() => addQuestion(section.id)} className="text-sm text-emerald-600 mt-2">+ Add Question</button>
            </div>
          ))}
          <button onClick={addSection} className="mt-4 w-full border-dashed border-2 p-2 rounded hover:bg-gray-50">+ Add Section</button>
        </div>

        <div className="border p-4 rounded bg-gray-50">
          <h3 className="font-semibold mb-4 text-xl">Live Preview</h3>
          {(assessment.sections || []).map((section) => (
            <div key={section.id} className="mb-4">
              <h4 className="font-medium text-lg mb-2">{section.title}</h4>
              {(section.questions || []).map((q) => {
                const isVisible = !q.validation?.conditional || responses[q.validation.conditional.questionId] === q.validation.conditional.value;
                if (!isVisible) return null;

                const isValid = validateQuestion(q);
                const commonProps = {
                  value: responses[q.id] ?? "",
                  onChange: (e) => handleResponseChange(q.id, e.target.value),
                  className: `border rounded px-2 py-1 w-full ${!isValid ? "border-red-500" : "border-gray-300"}`
                };

                return (
                  <div key={q.id} className="mb-4">
                    <label className="block font-medium">{q.text}{q.validation?.required && <span className="text-red-500">*</span>}</label>
                    {q.type === 'short-text' && <input type="text" {...commonProps} />}
                    {q.type === 'long-text' && <textarea {...commonProps} />}
                    {q.type === 'numeric' && <input type="number" {...commonProps} />}
                    {q.type === 'file-upload' && <input type="file" onChange={e => handleResponseChange(q.id, e.target.files[0])} className={commonProps.className} />}
                    {q.type === 'single-choice' && <select {...commonProps}><option value="">Select...</option>{q.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}</select>}
                    {!isValid && <div className="text-red-500 text-xs mt-1">Invalid input.</div>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
