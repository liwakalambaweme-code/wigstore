package com.wigstore.wigstore.service.rate;

import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;

// The clerk who walks to the Bank of Zambia. The bank's daily rates are published (free, no key)
// by Frankfurter as a list of rows, all measured against the euro, for example:
//   {"date":"2026-12-03","base":"EUR","quote":"ZMW","rate":22.82}
//   {"date":"2026-12-03","base":"EUR","quote":"USD","rate":1.0813}
// So kwacha for one dollar = (ZMW per euro) / (USD per euro).
@Component
public class BankOfZambiaRateProvider implements RateProvider {

    private static final String URL = "https://api.frankfurter.dev/v2/providers/boz/rates";

    // 1. A labelled box that matches ONE row of the JSON (names must match the JSON keys)
    private record Row(String date, String base, String quote, BigDecimal rate) {}

    private final RestClient client;

    // 2. Build the "phone" once, with a 5-second patience limit so a slow bank cannot freeze the shop
    public BankOfZambiaRateProvider() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(5000);
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    @Override
    public BigDecimal fetchUsdToZmw() {
        try {
            // 3. Make the call: the JSON list becomes an array of Row boxes
            Row[] rows = client.get().uri(URL).retrieve().body(Row[].class);

            // 4. Find the two rows we need
            Row zmw = find(rows, "ZMW");
            Row usd = find(rows, "USD");
            if (!zmw.base().equals(usd.base())) {
                throw new RateUnavailableException("The bank rates use different base currencies");
            }

            // 5. Divide, keeping 6 decimal places (BigDecimal refuses to divide without saying where to stop)
            BigDecimal result = zmw.rate().divide(usd.rate(), 6, RoundingMode.HALF_UP);
            if (result.signum() <= 0) {
                throw new RateUnavailableException("The bank rate came back as zero or negative");
            }
            return result;

        } catch (RateUnavailableException e) {
            throw e;                                  // our own message: pass it on untouched
        } catch (RuntimeException e) {
            // no internet, timeout, bad JSON, a missing number... all leave here as one kind of error
            throw new RateUnavailableException("Could not get the rate from the Bank of Zambia", e);
        }
    }

    // 6. A helper: search the list for the row whose "quote" is the currency we want
    private Row find(Row[] rows, String currency) {
        if (rows == null) {
            throw new RateUnavailableException("The Bank of Zambia sent nothing");
        }
        for (Row row : rows) {
            if (currency.equals(row.quote()) && row.rate() != null && row.base() != null) {
                return row;
            }
        }
        throw new RateUnavailableException("The bank list has no " + currency + " rate");
    }

    @Override
    public String sourceName() {
        return "Bank of Zambia";
    }
}
