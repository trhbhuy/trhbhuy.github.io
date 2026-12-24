/** One block of the "Research" section on the main page. */
export interface ResearchAreaItem {
    id: string;
    title: string;
    text: string;
}

/** One job or collaboration of "Experience" on the main page. */
export interface ExperienceItem {
    side: 'academic' | 'industry';
    role: string;
    organization: string;
    /** Lab, institute or department. */
    unit?: string;
    place: string;
    /** Flag of the country, path in public/. */
    flag?: string;
    period: string;
    /** Still going on: its circle on the timeline is filled. */
    current?: boolean;
    /** Path in public/. */
    logo: string;
    /** Version of the logo for dark mode, if it needs one. */
    logo_dark?: string;
}

/** One degree of "Education" on the main page. */
export interface EducationItem {
    degree: string;
    school: string;
    place: string;
    /** Flag of the country, path in public/. */
    flag?: string;
    period: string;
    /** Still going on: its circle on the timeline is filled. */
    current?: boolean;
    thesis?: string;
    supervisor?: string;
    /** Path in public/. */
    logo?: string;
    /** Version of the logo for dark mode, if it needs one. */
    logo_dark?: string;
    /** A dark logo without such a version: in dark mode it stands on a light round plate. */
    logo_plate?: boolean;
}

export interface BasePageConfig {
    type: 'about' | 'publication' | 'card' | 'text';
    title: string;
    description?: string;
}

export interface PublicationPageConfig extends BasePageConfig {
    type: 'publication';
    source: string;
    /** Topic chips above the list, in display order. Each one matches a `keywords` value in the BibTeX file. */
    topics?: string[];
    /** Google Scholar profile link. Filled in from `social.google_scholar` in config.toml, not set in the page file. */
    scholarUrl?: string;
}

export interface TextPageConfig extends BasePageConfig {
    type: 'text';
    source: string;
}

export interface CardItem {
    title: string;
    subtitle?: string;
    date?: string;
    content?: string;
    tags?: string[];
    link?: string;
    image?: string;
}

export interface CardPageConfig extends BasePageConfig {
    type: 'card';
    items: CardItem[];
}
