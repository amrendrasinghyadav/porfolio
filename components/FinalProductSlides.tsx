"use client"

import { type KeyboardEvent } from "react"
import NextSlideArea from "./NextSlideArea"
import { useSlideNavigation } from "./useSlideNavigation"

const FIRST_FINAL_PRODUCT_SLIDE = {
    title: "Organization setup",
    variant: "organization",
    image: "/projects/final-product-acco-frame-trimmed.svg",
    alt: "Accolade organization setup interface",
    descriptionLead: "A single view of every organization",
    description:
        "The landing page gives super admins a quick view of all organizations, their PMS setup, onboarding status, and assigned owners.",
} as const

const SECOND_FINAL_PRODUCT_SLIDE = {
    title: "Add a new organization — Empty state",
    variant: "organization-empty",
    image: "/projects/final-product-add-organization-empty-trimmed.svg",
    alt: "Accolade interface showing the empty state for adding a new organization",
    descriptionLead: "Adding a new organization",
    description:
        "The form asks only for the details needed to create the organization, such as basic information, owners, and supporting documents. The remaining setup happens later inside the organization workspace.",
} as const

const FINAL_PRODUCT_SLIDES = Array.from({ length: 14 }, (_, index) => {
    if (index === 1) return SECOND_FINAL_PRODUCT_SLIDE

    return {
        ...FIRST_FINAL_PRODUCT_SLIDE,
        title:
            index === 0
                ? FIRST_FINAL_PRODUCT_SLIDE.title
                : `${FIRST_FINAL_PRODUCT_SLIDE.title} ${index + 1}`,
        alt:
            index === 0
                ? FIRST_FINAL_PRODUCT_SLIDE.alt
                : `${FIRST_FINAL_PRODUCT_SLIDE.alt}, slide ${index + 1}`,
    }
})

type FinalProductSlidesProps = {
    slideImages?: readonly string[]
    slideVideos?: readonly (string | undefined)[]
    slideAltText?: readonly string[]
    slideContent?: readonly {
        descriptionLead: string
        description: string
    }[]
    slideCount?: number
}

export default function FinalProductSlides({
    slideImages,
    slideVideos,
    slideAltText,
    slideContent,
    slideCount = FINAL_PRODUCT_SLIDES.length,
}: FinalProductSlidesProps) {
    const finalProductSlides = FINAL_PRODUCT_SLIDES.slice(
        0,
        slideCount,
    ).map((slide, index) => ({
        ...slide,
        ...(slideImages?.[index] ? { image: slideImages[index] } : {}),
        ...(slideVideos?.[index] ? { video: slideVideos[index] } : {}),
        ...(slideAltText?.[index] !== undefined
            ? { alt: slideAltText[index] }
            : {}),
        ...(slideContent?.[index] ?? {}),
    }))
    const { activeIndex, transitioning, trackRef, onTransitionEnd, previous, next, choose } = useSlideNavigation(finalProductSlides.length)

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) return
        if (event.key === "ArrowLeft") {
            event.preventDefault()
            previous()
        }

        if (event.key === "ArrowRight") {
            event.preventDefault()
            next()
        }
    }

    return (
        <section
            className="final-product-slides"
            aria-label="Final product screens"
            aria-roledescription="carousel"
            data-interactive
            tabIndex={0}
            onKeyDown={handleKeyDown}
        >
            <NextSlideArea
                className="final-product-slides__viewport"
                activeIndex={activeIndex}
                slideCount={finalProductSlides.length}
                transitioning={transitioning}
                onPrevious={previous}
                onNext={next}
            >
                <div
                    ref={trackRef}
                    className="final-product-slides__track"
                    style={{
                        transform: `translate3d(-${activeIndex * 100}%, 0, 0)`,
                    }}
                    onTransitionEnd={onTransitionEnd}
                >
                    {finalProductSlides.map((slide, index) => (
                        <figure
                            className={`final-product-slides__frame${
                                "image" in slide
                                    ? " final-product-slides__frame--image"
                                    : ""
                            }`}
                            aria-hidden={activeIndex !== index}
                            key={slide.title}
                        >
                            <p className="final-product-slides__description">
                                <strong>{slide.descriptionLead}</strong>
                                <span aria-hidden="true"> - </span>
                                {slide.description}
                            </p>
                            <div className="final-product-slides__media">
                                {"video" in slide && slide.video ? (
                                    <video
                                        className="final-product-slides__video"
                                        src={slide.video}
                                        aria-label={slide.alt}
                                        autoPlay
                                        muted
                                        loop
                                        playsInline
                                        preload="metadata"
                                    />
                                ) : (
                                    <img
                                        className="final-product-slides__image"
                                        src={slide.image}
                                        alt={slide.alt}
                                    />
                                )}
                            </div>
                        </figure>
                    ))}

                </div>
            </NextSlideArea>

            <div
                className="final-product-slides__thumbnails"
                aria-label="Choose a final product screen"
            >
                {finalProductSlides.map((slide, index) => (
                    <button
                        className={activeIndex === index ? "is-active" : undefined}
                        type="button"
                        aria-label={`Show screen ${index + 1}: ${slide.title}`}
                        aria-pressed={activeIndex === index}
                        onClick={() => choose(index)}
                        key={slide.title}
                    >
                        <img
                            className="final-product-slides__thumbnail-image"
                            src={slide.image}
                            alt=""
                        />
                    </button>
                ))}
            </div>
        </section>
    )
}
