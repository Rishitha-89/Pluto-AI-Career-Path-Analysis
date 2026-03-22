import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { careerAPI, authAPI } from '../services/api';

const initialForm = {
    fullName: '',
    headline: '',
    targetRole: 'Software Engineer',
    email: '',
    phone: '',
    location: '',
    summary: '',
    skills: '',
    experience: '',
    education: '',
    projects: ''
};

const ResumeBuilder = ({ onBack }) => {
    const [formData, setFormData] = useState(initialForm);
    const [resumeFile, setResumeFile] = useState(null);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        setResumeFile(e.target.files?.[0] || null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!authAPI.isLoggedIn()) {
            setError('Please sign in to generate an ATS resume.');
            return;
        }
        setLoading(true);
        setError('');

        try {
            const profilePayload = {
                ...formData,
                projects: formData.projects ? [{ name: 'Projects', impact: formData.projects }] : [],
                experience: formData.experience ? [{ title: 'Experience', highlights: formData.experience.split('\n').filter(Boolean) }] : [],
                education: formData.education ? [{ school: formData.education }] : []
            };

            const response = await careerAPI.generateATSResume(profilePayload, resumeFile);
            setResult(response);
        } catch (err) {
            setError(err.message || 'Failed to generate ATS resume.');
        } finally {
            setLoading(false);
        }
    };

    const downloadFile = (base64, filename, mime) => {
        const link = document.createElement('a');
        link.href = `data:${mime};base64,${base64}`;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const resume = result?.resume;

    return (
        <div className="w-full max-w-6xl mx-auto px-6 py-16">
            <div className="flex items-center gap-3 mb-8">
                <button
                    onClick={onBack}
                    className="p-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-gray-300 hover:text-white hover:bg-white/[0.08]"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500">ATS Resume</p>
                    <h1 className="text-2xl font-bold text-white">Create or rewrite your resume</h1>
                </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-8 items-start">
                <motion.form
                    onSubmit={handleSubmit}
                    className="glass-card p-6 md:p-8 space-y-4"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    {error && (
                        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
                            {error}
                        </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-gray-400">Full Name</label>
                            <input
                                className="input-field mt-1"
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleChange}
                                placeholder="Alex Doe"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-400">Headline</label>
                            <input
                                className="input-field mt-1"
                                name="headline"
                                value={formData.headline}
                                onChange={handleChange}
                                placeholder="Backend Engineer | Cloud"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-gray-400">Target Role</label>
                            <input
                                className="input-field mt-1"
                                name="targetRole"
                                value={formData.targetRole}
                                onChange={handleChange}
                                placeholder="Senior Software Engineer"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-400">Location</label>
                            <input
                                className="input-field mt-1"
                                name="location"
                                value={formData.location}
                                onChange={handleChange}
                                placeholder="Remote / NYC"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-gray-400">Email</label>
                            <input
                                className="input-field mt-1"
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="alex@example.com"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-400">Phone</label>
                            <input
                                className="input-field mt-1"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="+1 555 0100"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-xs text-gray-400">Summary</label>
                        <textarea
                            className="input-field mt-1 min-h-[90px]"
                            name="summary"
                            value={formData.summary}
                            onChange={handleChange}
                            placeholder="3-4 lines that describe your impact and focus"
                        />
                    </div>

                    <div>
                        <label className="text-xs text-gray-400">Skills (comma separated)</label>
                        <input
                            className="input-field mt-1"
                            name="skills"
                            value={formData.skills}
                            onChange={handleChange}
                            placeholder="Python, AWS, PostgreSQL, React"
                        />
                    </div>

                    <div>
                        <label className="text-xs text-gray-400">Experience (one bullet per line)</label>
                        <textarea
                            className="input-field mt-1 min-h-[100px]"
                            name="experience"
                            value={formData.experience}
                            onChange={handleChange}
                            placeholder="Led migration to Kubernetes..."
                        />
                    </div>

                    <div>
                        <label className="text-xs text-gray-400">Education</label>
                        <textarea
                            className="input-field mt-1 min-h-[70px]"
                            name="education"
                            value={formData.education}
                            onChange={handleChange}
                            placeholder="B.S. Computer Science, 2023"
                        />
                    </div>

                    <div>
                        <label className="text-xs text-gray-400">Projects</label>
                        <textarea
                            className="input-field mt-1 min-h-[70px]"
                            name="projects"
                            value={formData.projects}
                            onChange={handleChange}
                            placeholder="Built an LLM-powered assistant for..."
                        />
                    </div>

                    <div className="pt-2">
                        <label className="block text-xs text-gray-400 mb-2">Upload existing resume (PDF)</label>
                        <div className="border border-white/[0.1] rounded-xl p-4 flex items-center justify-between gap-3 bg-white/[0.02]">
                            <div className="flex items-center gap-3 text-gray-400">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className="text-sm">
                                    {resumeFile ? resumeFile.name : 'No file selected'}
                                </span>
                            </div>
                            <label className="relative group cursor-pointer">
                                <input type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} />
                                <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm
                                    bg-gradient-to-r from-white/[0.08] to-white/[0.04]
                                    backdrop-blur-xl border border-white/[0.15]
                                    text-white shadow-lg shadow-black/20
                                    transition-all duration-300 ease-out
                                    hover:from-white/[0.15] hover:to-white/[0.08]
                                    hover:border-white/[0.25] hover:shadow-purple-500/10
                                    hover:scale-[1.02] active:scale-[0.98]
                                    before:absolute before:inset-0 before:rounded-xl before:bg-gradient-to-r before:from-purple-500/10 before:to-indigo-500/10 before:opacity-0 before:transition-opacity before:duration-300 group-hover:before:opacity-100">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    Upload
                                </span>
                            </label>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1">We will rewrite your content; upload is optional.</p>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                        {loading ? 'Generating...' : 'Generate ATS Resume'}
                        {!loading && (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                        )}
                    </button>
                </motion.form>

                <motion.div
                    className="glass-card p-6 md:p-8 h-full"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    {!resume && (
                        <div className="h-full flex flex-col items-center justify-center text-center text-gray-500">
                            <div className="w-12 h-12 rounded-full bg-white/[0.04] flex items-center justify-center mb-4">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                </svg>
                            </div>
                            <p className="text-white/80 font-semibold">Your ATS-ready resume will appear here</p>
                            <p className="text-sm text-gray-500 mt-2">Upload a PDF or start from scratch and we will rewrite it for recruiter screens.</p>
                        </div>
                    )}

                    {resume && (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3 justify-between">
                                <div>
                                    <h2 className="text-xl font-semibold text-white">{resume.fullName}</h2>
                                    <p className="text-sm text-gray-400">{resume.headline}</p>
                                    <p className="text-xs text-gray-500">{resume.contact?.email} {resume.contact?.phone ? ` • ${resume.contact.phone}` : ''}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => downloadFile(result.files.pdf, result.files.pdfFilename, 'application/pdf')}
                                        className="px-3 py-2 rounded-lg bg-white/[0.06] text-sm text-gray-200 hover:bg-white/[0.1]"
                                    >
                                        Download PDF
                                    </button>
                                    <button
                                        onClick={() => downloadFile(result.files.docx, result.files.docxFilename, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}
                                        className="px-3 py-2 rounded-lg bg-white/[0.06] text-sm text-gray-200 hover:bg-white/[0.1]"
                                    >
                                        Download DOCX
                                    </button>
                                </div>
                            </div>

                            {resume.summary && (
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-2">Summary</p>
                                    <p className="text-sm text-gray-200 leading-relaxed">{resume.summary}</p>
                                </div>
                            )}

                            {resume.keywords?.length > 0 && (
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-2">ATS Keywords</p>
                                    <div className="flex flex-wrap gap-2">
                                        {resume.keywords.map((kw) => (
                                            <span key={kw} className="px-2 py-1 rounded-full bg-white/[0.06] text-xs text-gray-200">
                                                {kw}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {resume.sections?.experience?.length > 0 && (
                                <div className="space-y-3">
                                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Experience</p>
                                    {resume.sections.experience.map((exp, idx) => (
                                        <div key={`${exp.title}-${idx}`} className="border border-white/[0.05] rounded-lg p-3">
                                            <p className="text-sm text-white font-semibold">{exp.title} {exp.company ? `@ ${exp.company}` : ''}</p>
                                            <p className="text-xs text-gray-500 mb-2">{[exp.location, exp.start, exp.end || 'Present'].filter(Boolean).join(' • ')}</p>
                                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-300">
                                                {(exp.highlights || []).map((line, i) => (
                                                    <li key={i}>{line}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {resume.sections?.projects?.length > 0 && (
                                <div className="space-y-3">
                                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Projects</p>
                                    {resume.sections.projects.map((proj, idx) => (
                                        <div key={`${proj.name}-${idx}`} className="border border-white/[0.05] rounded-lg p-3">
                                            <p className="text-sm text-white font-semibold">{proj.name}</p>
                                            <p className="text-xs text-gray-500 mb-1">{proj.role} {proj.tech?.length ? ` • ${proj.tech.join(', ')}` : ''}</p>
                                            {proj.impact && <p className="text-sm text-gray-300 mb-1">{proj.impact}</p>}
                                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-300">
                                                {(proj.highlights || []).map((line, i) => (
                                                    <li key={i}>{line}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {resume.sections?.education?.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Education</p>
                                    {resume.sections.education.map((ed, idx) => (
                                        <div key={`${ed.school}-${idx}`} className="text-sm text-gray-300">
                                            <p className="text-white font-semibold">{ed.school}</p>
                                            <p className="text-xs text-gray-500">{[ed.degree, ed.year].filter(Boolean).join(' • ')}</p>
                                            {ed.details && <p className="text-sm text-gray-300">{ed.details}</p>}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {(resume.sections?.skills?.core?.length || resume.sections?.skills?.tools?.length || resume.sections?.skills?.soft?.length) && (
                                <div className="space-y-2">
                                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Skills</p>
                                    <div className="flex flex-wrap gap-2">
                                        {resume.sections.skills.core?.map((skill) => (
                                            <span key={`core-${skill}`} className="px-2 py-1 rounded-full bg-primary/10 text-xs text-primary">
                                                {skill}
                                            </span>
                                        ))}
                                        {resume.sections.skills.tools?.map((tool) => (
                                            <span key={`tool-${tool}`} className="px-2 py-1 rounded-full bg-white/[0.06] text-xs text-gray-200">
                                                {tool}
                                            </span>
                                        ))}
                                        {resume.sections.skills.soft?.map((soft) => (
                                            <span key={`soft-${soft}`} className="px-2 py-1 rounded-full bg-white/[0.04] text-xs text-gray-300">
                                                {soft}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Provider attribution removed to avoid self-boasting */}
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
};

export default ResumeBuilder;
