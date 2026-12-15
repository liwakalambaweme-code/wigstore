package com.wigstore.wigstore.service.rate;

import java.math.BigDecimal;

// A "clerk": anything that can tell us how many kwacha one US dollar is worth.
// This is only a job description (an interface). It says WHAT must be done, never HOW.
public interface RateProvider {

    // kwacha for 1 US dollar; throws RateUnavailableException if the source cannot be reached or is unclear
    BigDecimal fetchUsdToZmw();

    // a short name shown in the console, for example "Bank of Zambia"
    String sourceName();
}
