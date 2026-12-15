package com.wigstore.wigstore.service.rate;
import java.math.*;

public interface RateProvider {
    BigDecimal fetchUsdToZmw();


    String sourceName();
}
