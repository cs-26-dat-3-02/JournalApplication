package util;

import java.util.regex.Pattern;

import journal.model.organisation.PatientData;
import journal.model.organisation.PersonData;

public class Sanitize {
  private static final Pattern DATE_PATTERN = Pattern.compile("[./]");
  private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[1-9]\\d{6,14}$");
  private static final Pattern USERNAME_PATTERN = Pattern.compile("[\\p{L}\\p{M}\\p{Pd}'\\s]+$");
  private static final Pattern BIGTEXT_PATTERN = Pattern.compile("^[\\p{L}\\p{M}\\p{N}\\p{P}\\p{Z}\\r\\n]*$");
  private static final Pattern ADDRESS_PATTERN = Pattern.compile("^[\\p{L}\\p{M}\\d][\\p{L}\\p{M}\\d\\s.,'\\-#/()&]*$");
  private static final Pattern MAIL_PATTERN = Pattern
      .compile("^[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.[\\p{L}]{2,}$");

  // if it complies with pattern then it return true.
  static public boolean sanitizeName(String name) {
    var matcher = USERNAME_PATTERN.matcher(name);
    return matcher.matches();
  }

  static public boolean sanitizePhone(String phone) {
    var matcher = PHONE_PATTERN.matcher(phone);
    return matcher.matches();
  }

  static public boolean sanitizeAddress(String Address) {
    var matcher = ADDRESS_PATTERN.matcher(Address);
    return matcher.matches();
  }

  static public boolean sanitizeBigtext(String text) {
    var matcher = BIGTEXT_PATTERN.matcher(text);
    return matcher.matches();
  }

  static public boolean sanitizeEmail(String email) {
    var matcher = BIGTEXT_PATTERN.matcher(email);
    return matcher.matches();
  }

  static public boolean sanitizePersonData(PersonData data) {
    return sanitizeName(data.firstName()) && sanitizeName(data.lastName()) &&
        sanitizePhone(data.phone()) && sanitizeEmail(data.email()) &&
        sanitizeAddress(data.address());
  }

  static public boolean sanitizePatientData(PatientData data) {
    return sanitizePersonData(data.person()) && sanitizeName(data.occupation())
        && sanitizeBigtext(data.naturalRemedies()) && sanitizeBigtext(data.other());
  }

}
