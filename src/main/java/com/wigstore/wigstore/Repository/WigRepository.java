
package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.HairType;
import com.wigstore.wigstore.model.Wig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;

public interface WigRepository extends JpaRepository<Wig, Long> {

    List<Wig> findByActiveTrue();

    List<Wig> findByActiveTrueAndHairType(HairType hairType);

    List<Wig> findByActiveTrueAndPriceUsdBetween(BigDecimal min, BigDecimal max);

    List<Wig> findByActiveTrueAndColorIgnoreCase(String color);

    // The "last wig" guard. The database itself checks the stock and takes it in ONE step,
    // so two buyers can never both get the last piece. Returns 1 if we got it, 0 if not.
    @Modifying
    @Query("update Wig w set w.stockQuantity = w.stockQuantity - :qty " +
           "where w.id = :id and w.active = true and w.stockQuantity >= :qty")
    int takeStock(@Param("id") Long id, @Param("qty") int qty);

    // used when an order is cancelled: put the wigs back on the shelf in one step
    @Modifying
    @Query("update Wig w set w.stockQuantity = w.stockQuantity + :qty where w.id = :id")
    int returnStock(@Param("id") Long id, @Param("qty") int qty);

    // fresh stock number straight from the database (used to tell a buyer how many are left)
    @Query("select w.stockQuantity from Wig w where w.id = :id")
    Integer findStockById(@Param("id") Long id);
}
