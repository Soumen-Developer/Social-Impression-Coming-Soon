import { createContext, useContext } from 'react'
export const Page = createContext(null)
export const usePage = () => useContext(Page)
