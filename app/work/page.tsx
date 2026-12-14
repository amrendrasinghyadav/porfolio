import type { Metadata } from "next"
import WorkLanding from "./WorkLanding"

export const metadata: Metadata = {
    title: "Work",
}

export default function WorkPage() {
    return <WorkLanding />
}
