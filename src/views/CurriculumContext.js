import { createContext, useContext } from 'react'

/** Curriculum data plus the lookups and actions every view shares. Built in Dashboard.jsx. */
export const CurriculumContext = createContext(null)
export const useCurriculum = () => useContext(CurriculumContext)
