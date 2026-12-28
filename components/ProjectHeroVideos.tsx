"use client"

import { type KeyboardEvent } from "react"
import NextSlideArea from "./NextSlideArea"
import { useSlideNavigation } from "./useSlideNavigation"

type ProjectHeroVideosProps = {
    title: string
    videos: readonly string[]
}

export default function ProjectHeroVideos({
    title,
    videos,
}: ProjectHeroVideosProps) {
    const { activeIndex, transitioning, previous, next, choose } = useSlideNavigation(videos.length)
    const activeVideo = videos[activeIndex]

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) return
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault()
            if (event.key === "ArrowLeft") previous()
            else next()
        }
    }

    return (
        <figure className="project-detail__hero project-detail__hero--video-carousel" tabIndex={0} onKeyDown={handleKeyDown}>
            <NextSlideArea
                className="project-hero-videos__media"
                activeIndex={activeIndex}
                slideCount={videos.length}
                transitioning={transitioning}
                onPrevious={previous}
                onNext={next}
            >
                <video
                    key={activeVideo}
                    src={activeVideo}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-label={`${title} interface demonstration ${activeIndex + 1} of ${videos.length}`}
                />
            </NextSlideArea>

            <figcaption
                className="project-hero-videos__controls"
                aria-label="Choose a project demonstration"
            >
                <button
                    type="button"
                    onClick={previous}
                    aria-label="Show previous demonstration"
                >
                    ←
                </button>
                <div className="project-hero-videos__pages">
                    {videos.map((video, index) => (
                        <button
                            className={
                                index === activeIndex ? "is-active" : undefined
                            }
                            type="button"
                            onClick={() => choose(index)}
                            aria-label={`Show demonstration ${index + 1}`}
                            aria-pressed={index === activeIndex}
                            key={video}
                        >
                            {String(index + 1).padStart(2, "0")}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={next}
                    aria-label="Show next demonstration"
                >
                    →
                </button>
            </figcaption>
        </figure>
    )
}
