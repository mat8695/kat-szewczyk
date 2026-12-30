import { type SchemaTypeDefinition } from 'sanity'
import { aboutMeType } from './aboutMe'
import { leadType } from './lead'
import { pageSeoType } from './pageSeo'
import { preBriefType } from './preBrief'
import { preBriefAnswerType } from './preBriefAnswer'
import { preBriefQuestionType } from './preBriefQuestion'
import { preBriefSettingsType } from './preBriefSettings'
import { projectType } from './project'
import { serviceType } from './service'
import { serviceItemType } from './serviceItem'
import { testimonialType } from './testimonial'
import { webSettingsType } from './webSettings'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    projectType,
    serviceType,
    serviceItemType,
    testimonialType,
    leadType,
    aboutMeType,
    preBriefType,
    preBriefAnswerType,
    preBriefQuestionType,
    preBriefSettingsType,
    webSettingsType,
    pageSeoType,
  ],
}
