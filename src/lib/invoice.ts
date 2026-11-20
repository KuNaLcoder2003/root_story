/* GST breakdown for tax-inclusive prices. Same state as the seller →
   CGST + SGST; another state → IGST. Confirm rates with your CA. */

export interface GstBreakdown {
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  intraState: boolean;
  ratePercent: number;
}

export function gstBreakdown(totalInclusivePaise: number, ratePercent: number, sellerState: string, buyerState: string): GstBreakdown {
  const intraState = sellerState.trim().toLowerCase() === buyerState.trim().toLowerCase();
  const taxablePaise = Math.round(totalInclusivePaise / (1 + ratePercent / 100));
  const totalTaxPaise = totalInclusivePaise - taxablePaise;
  const half = Math.floor(totalTaxPaise / 2);
  return {
    taxablePaise,
    cgstPaise: intraState ? half : 0,
    sgstPaise: intraState ? totalTaxPaise - half : 0,
    igstPaise: intraState ? 0 : totalTaxPaise,
    totalTaxPaise,
    intraState,
    ratePercent,
  };
}
