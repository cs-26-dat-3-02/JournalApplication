import { Patient, PatientOverview, HealthEntry, Author } from "../types/organisation"
import { Finding } from "../types/finding"
import { JournalNote } from "../types/journal"


export const patientPlaceholder: Patient = {
  // Person
  id: 0,
  firstName: "Max",
  lastName: "Verstappen",
  phone: "+43 662 6582-0", // Red bull HQ Austria
  email: "MaxVerstappen@RedBull.ru",
  address: "Austria, Red Bull HQ",
  dateOfBirth: "30-09-1997",

  // Patient
  state: "active",
  createdDate: "01-11-2026",
  shortDescription: "F1 Driver for RedBull",
  occupation: "F1 driver",
  naturalRemedies: "Spider Lilly",
  other: "Bruger indlægssåler i hverdagssko",
  consentDate: "03-11-2026",
  consentSignature: "awd",
  consentLanguage: "en",
  lastActivity: "2007-12-03",
  healthEntries: [
    {
      id: 0,
      category: "allergy",
      name: "Bistik",
      description: "nafylaktisk reaktion. Har adrenalinpen med.",
      important: true
    },
    {
      id: 1,
      category: "allergy",
      name: "Pollen",
      description: "Høfeber om foråret.",
      important: false
    },
    {
      id: 2,
      category: "diagnosis",
      name: "Hjertemagnyl 75 mg",
      description: "Blodfortyndende – øget blødning ved beskæring.",
      important: true
    },
    {
      id: 3,
      category: "medication",
      name: "Diabetes mellitus type 2",
      description: "abletbehandlet siden 2015. Nedsat blodcirkulation i fødderne.",
      important: true
    },
    {
      id: 4,
      category: "medication",
      name: "Metformin 500 mg",
      description: "2 gange dagligt.",
      important: false
    }
  ],
  feet: [],

}


const placeholderAuthor: Author = {
  id: 0,
  firstName: "Anna",
  lastName: "Jensen",
};

export const placeholderJournalNotes: JournalNote[] = [
  {
    id: 0,
    state: "approved",
    title: "firstConsultation",
    createdDate: "2026-11-01",
    approvedDate: null,
    lastSaved: "2026-11-01",
    subjective: "Patient reports recurring back pain.",
    objective: "Patient shows limited mobility.",
    treatmentPlan: "Continue physiotherapy and reassess.",
    author: placeholderAuthor,
    overviewImages: [],
    registrations: [],
    corrections: [],
  },
  {
    id: 1,
    state: "approved",
    title: "followUp",
    createdDate: "2026-11-05",
    approvedDate: "2026-11-05",
    lastSaved: "2026-11-05T14:00:00Z",
    subjective: "Patient reports improvement since last visit.",
    objective: "Improved range of motion.",
    treatmentPlan: "Continue current treatment plan.",
    author: placeholderAuthor,
    overviewImages: [],
    registrations: [],
    corrections: [],
  },
  {
    id: 2,
    state: "draft",
    title: "followUp",
    createdDate: "2026-11-10",
    approvedDate: null,
    lastSaved: "2026-11-10",
    subjective: "Patient experiences occasional discomfort.",
    objective: "Mobility continues to improve.",
    treatmentPlan: "Schedule another follow-up in two weeks.",
    author: placeholderAuthor,
    overviewImages: [],
    registrations: [],
    corrections: [],
  },
];

export const patientOverviewPlaceholder: PatientOverview = {
  patient: patientPlaceholder,
  importantEntries: patientPlaceholder.healthEntries,
  activeFindings: [{
    id: 0,
    state: "active",
    footId: 1,
    view: "top",
    placement: "somewhere",
    firstRegistered: "2007-12-03",
    symbolType: { id: 0, name: "awd", category: "skin", icon: "wad" }
  }],
  journalHistory: placeholderJournalNotes
}
