import { Patient } from "../types/organisation"

export const patientPlaceholder: Patient = {
  // Person
  id: 0,
  firstName: "Max",
  lastName: "Verstappen",
  phone: "+43 662 6582-0", // Red bull HQ Austria
  email: "MaxVerstappen@RedBull.ru",
  address: "Austria, Red Bull HQ",
  dateOfBirth: "30.09.1997",

  // Patient
  state: "active",
  createdDate: "01.11.2026",
  shortDescription: "F1 Driver for RedBull",
  occupation: "F1 driver",
  naturalRemedies: "Spider Lilly",
  other: "Bruger indlægssåler i hverdagssko",
  consentDate: "03.11.2026",
  consentSignature: "",
  consentLanguage: "en",
  lastActivity: "03.11.2026 af Peter Griffin ",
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