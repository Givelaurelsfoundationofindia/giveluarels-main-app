// Mirrors backend/src/utils/validate.js exactly (GENDERS, CLASSES,
// SCHOOL_TYPES, BDM_SCHOOL_TYPES, STATES) - the frontend can't import
// backend code directly, and the existing desktop Register.js /
// BdmRegisterStudent.jsx already carry their own copies of these same
// values for the same reason. Source of truth stays the backend; if
// these ever drift, the backend's assertOneOf() rejects the mismatch
// rather than silently accepting it.
export const GENDERS = ['Male', 'Female'];
export const CLASSES = ['6', '7', '8', '9'];
export const SCHOOL_TYPES = ['Government School', 'Private School'];
export const BDM_SCHOOL_TYPES = [...SCHOOL_TYPES, 'Orphan Student'];
export const STATES = ['Andhra Pradesh', 'Telangana', 'Kerala', 'Tamil Nadu', 'Karnataka'];

export const CLASS_OPTIONS = CLASSES.map((c) => ({ value: c, label: `Class ${c}` }));
