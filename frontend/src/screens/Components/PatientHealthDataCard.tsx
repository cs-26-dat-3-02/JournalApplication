import { StyleSheet, Text, View } from "react-native";


import { HealthEntry } from "../../types/organisation"
import React from "react";


export default function PatientHealthDataCard() {

  /* Retrive Health data entries */

  let healthEntires: HealthEntry[] = [{
    id: 0,
    category: "allergy",
    name: "AvAv",
    description: "han har nok ondt",
    important: true
  },
  {
    id: 1,
    category: "diagnosis",
    name: "Prosit",
    description: "Han er nok forkølet",
    important: true
  }
  ];


  // Potentially sort the list before use
  return (
    <View>
      <Text> Allergy</Text>
      {healthEntires.map((e, i) => {
        if (e.category == "allergy")
          return (<Text key={i}> {i}:{e.name} </Text>);
      })
      }
      <Text> Diagnoses</Text>
      {healthEntires.map((e, i) => {
        if (e.category == "diagnosis")
          return (<Text key={i}> {i}:{e.name} </Text>);
      })
      }
      <Text> Medication </Text>
      {healthEntires.map((e, i) => {
        if (e.category == "medication")
          return (<Text key={i}> {i}:{e.name} </Text>);
      })
      }


    </View>
  );
}


/*

Patient over view
  <div class="card">
    <div class="card-head"><h2>Sundhedsdata</h2><a class="iconbtn" href="patient-rediger.html" aria-label="Rediger"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></a></div>
    <div class="card-body"><dl class="dl">
      <dt><span class="hlabel"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/></svg>Cave</span></dt><dd><ul class="hview"><li><b>Bistik</b> <span class="chip chip-active"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12l-2.5 4L17 12H5"/></svg> Vigtig</span><span>Anafylaktisk reaktion. Har adrenalinpen med.</span></li><li><b>Pollen</b><span>Høfeber om foråret.</span></li></ul></dd>
      <dt><span class="hlabel"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2c0 6 12 4 12 10S6 16 6 22M18 2c0 6-12 4-12 10s12 4 12 10M8 5h8M7 12h10M8 19h8"/></svg>Kroniske diagnoser</span></dt><dd><ul class="hview"><li><b>Diabetes mellitus type 2</b> <span class="chip chip-active"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12l-2.5 4L17 12H5"/></svg> Vigtig</span><span>Tabletbehandlet siden 2015. Nedsat blodcirkulation i fødderne.</span></li></ul></dd>
      <dt><span class="hlabel"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z"/><path d="m8.5 8.5 7 7"/></svg>Relevant medicin</span></dt><dd><ul class="hview"><li><b>Hjertemagnyl 75 mg</b> <span class="chip chip-active"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12l-2.5 4L17 12H5"/></svg> Vigtig</span><span>Blodfortyndende – øget blødning ved beskæring.</span></li><li><b>Metformin 500 mg</b><span>2 gange dagligt.</span></li></ul></dd>
      <dt>Naturlægemidler</dt><dd>Ingen</dd>
      <dt>Øvrigt</dt><dd>Bruger indlægssåler i hverdagssko</dd>
    </dl>
    <p class="xs muted" style="margin-top:16px">Sidst opdateret 12.09.2026 af Bruger Brugersen</p></div>
  </div>



Notering 1

  <div class="card">
    <div class="card-head"><h2>Sundhedsdata</h2><span class="small muted">Uændret siden 12.09.2026</span></div>
    <div class="card-body stack" style="gap:16px">
      <dl class="dl">
        <dt><span class="hlabel"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/></svg>Cave</span></dt><dd><ul class="hview"><li><b>Bistik</b> <span class="chip chip-active"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12l-2.5 4L17 12H5"/></svg> Vigtig</span><span>Anafylaktisk reaktion. Har adrenalinpen med.</span></li><li><b>Pollen</b><span>Høfeber om foråret.</span></li></ul></dd>
        <dt><span class="hlabel"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2c0 6 12 4 12 10S6 16 6 22M18 2c0 6-12 4-12 10s12 4 12 10M8 5h8M7 12h10M8 19h8"/></svg>Kroniske diagnoser</span></dt><dd><ul class="hview"><li><b>Diabetes mellitus type 2</b> <span class="chip chip-active"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12l-2.5 4L17 12H5"/></svg> Vigtig</span><span>Tabletbehandlet siden 2015. Nedsat blodcirkulation i fødderne.</span></li></ul></dd>
        <dt><span class="hlabel"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z"/><path d="m8.5 8.5 7 7"/></svg>Relevant medicin</span></dt><dd><ul class="hview"><li><b>Hjertemagnyl 75 mg</b> <span class="chip chip-active"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12l-2.5 4L17 12H5"/></svg> Vigtig</span><span>Blodfortyndende – øget blødning ved beskæring.</span></li><li><b>Metformin 500 mg</b><span>2 gange dagligt.</span></li></ul></dd>
        <dt>Naturlægemidler</dt><dd>Ingen</dd>
        <dt>Øvrigt</dt><dd>Bruger indlægssåler i hverdagssko</dd>
      </dl>
      <div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:14px">
        <p class="small muted">Spørg kort til ændringer i medicin eller helbred.</p>
        <a class="btn btn-secondary btn-sm" href="patient-rediger.html"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>Rediger</a>
      </div>
    </div>
  </div>
*/
