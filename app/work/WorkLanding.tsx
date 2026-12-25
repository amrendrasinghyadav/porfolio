import Link from "next/link"
import DesktopProjectRail from "../../components/DesktopProjectRail"
import EditorialFooter from "../../components/EditorialFooter"
import HeroSection from "../../components/hero/HeroSection"
import ProjectCardMedia from "../../components/ProjectCardMedia"
import SelectedWorkCarousel from "../../components/SelectedWorkCarousel"
import SiteFooter from "../../components/SiteFooter"
import TestimonialsCarousel from "../../components/TestimonialsCarousel"
import EditorialTestimonials from "../../components/EditorialTestimonials"
import { PROJECTS } from "./projects"

export default function WorkLanding({ homepage = false }: { homepage?: boolean }) {
    return (
        <main className={`shell shell--work${homepage ? " shell--home" : ""}`}>
            <div className="work-page-stack">
                <div className="work-hero-shell">
                    <HeroSection showTexture={!homepage} animateHeadline={homepage} />
                </div>
                <div className="work-reveal-stack">
                    <div className="work-content-panel">
                        <section
                            id="selected-work"
                            className={`section section--page selected-work${homepage ? " selected-work--carousel" : ""}`}
                            aria-labelledby="selected-work-title"
                        >
                            <div className="selected-work__sticky">
                                <h2 id="selected-work-title" className="selected-work__title">
                                    Selected work
                                </h2>
                                {homepage ? <SelectedWorkCarousel /> : <DesktopProjectRail>
                                    {PROJECTS.map((project) => (
                                        <li key={project.slug}>
                                            <Link
                                                className="project-card"
                                                href={`/work/${project.slug}`}
                                                aria-label={project.title}
                                            >
                                                <ProjectCardMedia
                                                    images={
                                                        project.cardImages ??
                                                        ([
                                                            project.image,
                                                            project.image,
                                                            project.image,
                                                            project.image,
                                                        ] as const)
                                                    }
                                                    client={project.client ?? "Accolade"}
                                                    title={project.title}
                                                />
                                                <p className="work-description">
                                                    {project.description}
                                                </p>
                                            </Link>
                                        </li>
                                    ))}
                                </DesktopProjectRail>}
                            </div>
                        </section>
                        {homepage ? <EditorialTestimonials /> : <TestimonialsCarousel />}
                        {!homepage && <SiteFooter />}
                    </div>
                    {homepage && <EditorialFooter />}
                </div>
            </div>
        </main>
    )
}
