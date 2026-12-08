# REST behandling

## Overblik

Netkoden benytter to specifikke biblioteker til behandling

- **Spring Security**: annoteringsbaseret REST behandling med server og bruger sikkerhedsfunktioner.
- **Jakarta EE (tidl. Java Platform, Enterprise Edition)**: virksomheds-niveau formatering og integration af web-udvikling standarder i java.

Relateret klasser bevares i folderen "journalingapp" (main->java->com->innowell->journalingapp).


## URL

URLen for given funktioner er selvvalgte, de skal bare følge et enkelt konvention, med og uden /api prefixen.
Denne distinktion udnyttes til at definere forskellen mellem webside replikation med ingen prefix, og med /api prefixen, til requests som serveren skal behandle.

Som generel sikkerhedsforstaltning, tillader kun api requests, hvis en given klient har en aktiv session, med mindre en given endpoint er inkluderet i den "SecurityFilterChain" Bean der ligger i "SecurityConfig" (journalingapp->config->SecurityConfig), såsom login api requesten.

### Eksempel
```
// login web siden
"/users/login"

// send login request med login detaljer
"/api/users/login"
```


## Annoteringer

En klasse der behandler requests skal annoteres med "@RestController", og kan valgfrit annoteres med "@RequestMapping" til at rute alle requests med en given URL prefix gennem til den specifikke klasse.

Specifikke request typer, såsom POST og PUT, styres også gennem annotationer, som følger den følgende tabel:

| Request type | annotering |
| --- | --- |
| GET | @GetMapping |
| POST | @PostMapping |
| PUT | @PutMapping |
| PATCH | @PatchMapping |
| DELETE | @DeleteMapping |
Hvis andre typer er ønsket, kan de manuelt sættes op vha. [RequestMappingHandlerMapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html#mvc-ann-requestmapping-composed:~:text=Explicit%20Registrations,-See).

Vores projekt har også dets egne annotationer, der automatisk kun tillader requests til en given metode, hvis deres session har den tilhørende rolle.

| Rolle | annotering |
| --- | --- |
| Foot Care Practicioner | @IsFCP |
| Klinik admin | @IsClinicAdmin |
| System admin | @IsSystemAdmin |

### Eksempel:
```java
@RestController
@RequestMapping("/api")
public class Rest {

  @PostMapping("/test")
  @IsFCP
  ResponseEntity<DinKlasse> testMetode(
    @RequestParam String testStreng,
    HttpServletRequest request,
    HttpServletResponse response
    ) {
    return ResponseEntity.ok(new DinKlasse());
  }
}
```

## Projekt Api Endpoints
Det antages at alle endpoints har prefixen "/api", så det ikke bør skrives for hvert endpoint.

### Bruger Behandling


| Endpoint | Request type | Parametre | Retur værdi | Beskrivelse |
| --- | --- | --- | --- | --- |
| /user/login | POST | [LoginRequest](../backend/src/main/java/journal/model/organisation/LoginRequest.java) | [UserData](../backend/src/main/java/journal/model/organisation/UserAccount.java) | login til konto. Har ingen adgangskrav, og skaber en session token i backend |
| /user/register | PUT | [RegisterRequest](../backend/src/main/java/journal/model/organisation/RegisterRequest.java) | [UserData](../backend/src/main/java/journal/model/organisation/UserAccount.java) | Opretter bruger til en given klinik. Kræver klinik administrator clearance |
