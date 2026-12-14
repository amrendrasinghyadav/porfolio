"use client"

import { createContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import LiquidNavGlass from "@/components/LiquidNavGlass"

export const CaseStudyActiveContext = createContext<Dispatch<SetStateAction<number>> | null>(null)

export default function CaseStudyRail({ children }: { children: ReactNode }) {
    const [active, setActive] = useState(-1)
    return (
        <CaseStudyActiveContext.Provider value={setActive}>
            <LiquidNavGlass active={active} variant="sidebar">{children}</LiquidNavGlass>
        </CaseStudyActiveContext.Provider>
    )
}
