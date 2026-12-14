import AboutWhiteboard from "@/components/AboutWhiteboard"
import AboutIntroduction from "@/components/AboutIntroduction"

const EMAIL = "amr2003sngh@gmail.com"
const LINKEDIN = "https://www.linkedin.com/in/amrendrasinghyadav/"

export default function AboutPanelContent() {
    return (
        <>
            <div className="about-panel__intro"><AboutIntroduction /></div>

            <AboutWhiteboard email={EMAIL} linkedinUrl={LINKEDIN} />

        </>
    )
}
