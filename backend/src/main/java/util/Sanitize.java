package util;

import journal.model.organisation.PatientData;
import journal.model.organisation.PersonData;

public class Sanitize {
  static public String sanitizeName(String name) {
    final String regex = "[\\p{L}\\p{M}\\p{Pd}'\\s]*$";
    name.trim().replace(regex, "");
    return (name != null && !name.isEmpty()) ? name : null;
  }

  static public String sanitizePhone(String phone) {
    final String formatRefex = "(?!^\\+)[^\\d]", regex = "^\\+?[1-9]\\d{6,14}$";
    phone.trim().replace(formatRefex, "").replace(regex, "");
    return (phone != null && !phone.isEmpty()) ? phone : null;
  }

  static public String sanitizeAddress(String Address) {
    final String regex = "^[\\p{L}\\p{M}\\d][\\p{L}\\p{M}\\d\\s.,'\\-#/()&]*$";
    Address.trim().replace(regex, "");
    return (Address != null && !Address.isEmpty()) ? Address : null;
  }

  static public String sanitizeBigtext(String text) {
    final String regex = "^[\\p{L}\\p{M}\\p{N}\\p{P}\\p{Z}\\r\\n]*$";
    text.trim().replace(regex, "");
    return (text != null && !text.isEmpty()) ? text : null;
  }

  static public String sanitizeEmail(String email) {
    final String regex = "^[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.[\\p{L}]{2,}$";
    email.trim().toLowerCase().replace(regex, "");
    return (email != null && !email.isEmpty()) ? email : null;
  }

  static public String sanitizeDate(String date) {
    final String regex = "[./]";
    date.trim().toLowerCase().replace(regex, "");
    return (date != null && !date.isEmpty()) ? date : null;
  }

  static public PersonData sanitizePersonData(PersonData data) {
    return new PersonData(
        sanitizeName(data.firstName()), sanitizeName(data.lastName()), sanitizePhone(data.phone()),
        sanitizeEmail(data.email()), sanitizeAddress(data.address()), data.dateOfBirth());
  }

  static public PatientData sanitizePatientData(PatientData data) {
    return new PatientData(sanitizePersonData(data.person()), sanitizeName(data.occupation()),
        sanitizeBigtext(data.naturalRemedies()), sanitizeBigtext(data.other()));
  }

}
