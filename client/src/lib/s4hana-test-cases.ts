export interface S4HANATestCase {
  id: string;
  name: string;
  description: string;
  module: string;
  scenario: string;
  messageType: string;
  direction: "Outbound" | "Inbound" | "Bidirectional";
  format: string;
  payload: string;
  expectedResponse?: string;
  tags: string[];
}

export interface DesignSpecTestCase {
  id: string;
  name: string;
  description: string;
  scenario: string;
  sourceSystem: string;
  targetSystem: string;
  messageType: string;
  format: string;
  payload: string;
  tags: string[];
}

export const s4hanaModules = [
  { id: "sd", name: "SD - Sales & Distribution" },
  { id: "mm", name: "MM - Materials Management" },
  { id: "fi", name: "FI - Financial Accounting" },
  { id: "hr", name: "HR - Human Capital Mgmt" },
  { id: "pp", name: "PP - Production Planning" },
  { id: "qm", name: "QM - Quality Management" },
  { id: "wm", name: "WM - Warehouse Management" },
  { id: "bp", name: "BP - Business Partner" },
] as const;

export const s4hanaTestCases: S4HANATestCase[] = [
  {
    id: "s4-sd-salesorder-create",
    name: "Sales Order Create (ORDERS05)",
    description: "Create a standard sales order via IDoc ORDERS05 with header, partner, and line item data",
    module: "sd",
    scenario: "Order to Cash",
    messageType: "ORDERS05",
    direction: "Inbound",
    format: "IDoc XML",
    tags: ["sales-order", "idoc", "o2c"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<ORDERS05>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000001</DOCNUM>
      <IDOCTYP>ORDERS05</IDOCTYP>
      <MESTYP>ORDERS</MESTYP>
      <SNDPRT>KU</SNDPRT>
      <SNDPRN>CUST001</SNDPRN>
      <RCVPRT>LS</RCVPRT>
      <RCVPRN>S4HCLNT100</RCVPRN>
    </EDI_DC40>
    <E1EDK01 SEGMENT="1">
      <ACTION>000</ACTION>
      <CURCY>USD</CURCY>
      <WKURS>1.00000</WKURS>
      <BSART>OR</BSART>
      <BELNR>PO-2025-00100</BELNR>
    </E1EDK01>
    <E1EDK14 SEGMENT="1">
      <QUALF>001</QUALF>
      <ORGID>1000</ORGID>
    </E1EDK14>
    <E1EDK14 SEGMENT="1">
      <QUALF>006</QUALF>
      <ORGID>10</ORGID>
    </E1EDK14>
    <E1EDK14 SEGMENT="1">
      <QUALF>007</QUALF>
      <ORGID>00</ORGID>
    </E1EDK14>
    <E1EDKA1 SEGMENT="1">
      <PARVW>AG</PARVW>
      <PARTN>0000001000</PARTN>
      <NAME1>Acme Industries</NAME1>
    </E1EDKA1>
    <E1EDKA1 SEGMENT="1">
      <PARVW>WE</PARVW>
      <PARTN>0000001001</PARTN>
      <NAME1>Acme Industries - Warehouse</NAME1>
    </E1EDKA1>
    <E1EDP01 SEGMENT="1">
      <POSEX>000010</POSEX>
      <MENGE>100.000</MENGE>
      <MENEE>EA</MENEE>
      <BMENG>100.000</BMENG>
      <E1EDP19 SEGMENT="1">
        <QUALF>002</QUALF>
        <IDTNR>MAT-FG-001</IDTNR>
      </E1EDP19>
      <E1EDP20 SEGMENT="1">
        <WMENG>001</WMENG>
        <EDATU>2025-03-15</EDATU>
      </E1EDP20>
      <E1EDPS1 SEGMENT="1">
        <KSCHL>ZPR0</KSCHL>
        <KBETR>100.00</KBETR>
        <KOEIN>USD</KOEIN>
      </E1EDPS1>
    </E1EDP01>
    <E1EDP01 SEGMENT="1">
      <POSEX>000020</POSEX>
      <MENGE>50.000</MENGE>
      <MENEE>EA</MENEE>
      <E1EDP19 SEGMENT="1">
        <QUALF>002</QUALF>
        <IDTNR>MAT-FG-002</IDTNR>
      </E1EDP19>
      <E1EDPS1 SEGMENT="1">
        <KSCHL>ZPR0</KSCHL>
        <KBETR>250.00</KBETR>
        <KOEIN>USD</KOEIN>
      </E1EDPS1>
    </E1EDP01>
  </IDOC>
</ORDERS05>`,
    expectedResponse: `<?xml version="1.0" encoding="UTF-8"?>
<ORDERS05_RESPONSE>
  <STATUS>SUCCESS</STATUS>
  <SALES_ORDER>0000100500</SALES_ORDER>
  <MESSAGE>Sales order created successfully</MESSAGE>
</ORDERS05_RESPONSE>`,
  },
  {
    id: "s4-sd-delivery-create",
    name: "Delivery Notification (DESADV)",
    description: "Outbound delivery notification IDoc with shipment and item details",
    module: "sd",
    scenario: "Order to Cash",
    messageType: "DESADV.DELVRY07",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["delivery", "idoc", "o2c", "shipping"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<DELVRY07>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000010</DOCNUM>
      <IDOCTYP>DELVRY07</IDOCTYP>
      <MESTYP>DESADV</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
      <RCVPRT>KU</RCVPRT>
      <RCVPRN>CUST001</RCVPRN>
    </EDI_DC40>
    <E1EDL20 SEGMENT="1">
      <VBELN>0080100500</VBELN>
      <VSTEL>1000</VSTEL>
      <VKORG>1000</VKORG>
      <LFART>LF</LFART>
      <LDDAT>20250320</LDDAT>
      <LFDAT>20250322</LFDAT>
      <BTGEW>150.000</BTGEW>
      <NTGEW>120.000</NTGEW>
      <GEWEI>KG</GEWEI>
      <E1EDL24 SEGMENT="1">
        <POSNR>000010</POSNR>
        <MATNR>MAT-FG-001</MATNR>
        <ARKTX>Finished Product A</ARKTX>
        <LFIMG>100.000</LFIMG>
        <VRKME>EA</VRKME>
        <LGORT>1000</LGORT>
        <CHARG>BATCH2025A</CHARG>
      </E1EDL24>
      <E1ADRM1 SEGMENT="1">
        <PARTNER_Q>WE</PARTNER_Q>
        <NAME1>Acme Industries - Warehouse</NAME1>
        <STRAS>456 Industrial Blvd</STRAS>
        <ORT01>Chicago</ORT01>
        <REGIO>IL</REGIO>
        <PSTLZ>60601</PSTLZ>
        <LAND1>US</LAND1>
      </E1ADRM1>
    </E1EDL20>
  </IDOC>
</DELVRY07>`,
  },
  {
    id: "s4-sd-invoice-create",
    name: "Billing Document (INVOIC02)",
    description: "Outbound invoice IDoc with pricing, tax, and payment terms",
    module: "sd",
    scenario: "Order to Cash",
    messageType: "INVOIC02",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["invoice", "billing", "idoc", "o2c"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<INVOIC02>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000020</DOCNUM>
      <IDOCTYP>INVOIC02</IDOCTYP>
      <MESTYP>INVOIC</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
      <RCVPRT>KU</RCVPRT>
      <RCVPRN>CUST001</RCVPRN>
    </EDI_DC40>
    <E1EDK01 SEGMENT="1">
      <CURCY>USD</CURCY>
      <FKART>F2</FKART>
      <BELNR>90000100500</BELNR>
      <DATUM>20250325</DATUM>
    </E1EDK01>
    <E1EDK02 SEGMENT="1">
      <QUALF>012</QUALF>
      <BELNR>0000100500</BELNR>
    </E1EDK02>
    <E1EDKA1 SEGMENT="1">
      <PARVW>RE</PARVW>
      <PARTN>0000001000</PARTN>
      <NAME1>Acme Industries</NAME1>
    </E1EDKA1>
    <E1EDP01 SEGMENT="1">
      <POSEX>000010</POSEX>
      <MENGE>100.000</MENGE>
      <MENEE>EA</MENEE>
      <VPREI>100.00</VPREI>
      <NETWR>10000.00</NETWR>
    </E1EDP01>
    <E1EDP01 SEGMENT="1">
      <POSEX>000020</POSEX>
      <MENGE>50.000</MENGE>
      <MENEE>EA</MENEE>
      <VPREI>250.00</VPREI>
      <NETWR>12500.00</NETWR>
    </E1EDP01>
    <E1EDS01 SEGMENT="1">
      <SUMID>001</SUMID>
      <SUMME>22500.00</SUMME>
    </E1EDS01>
    <E1EDS01 SEGMENT="1">
      <SUMID>002</SUMID>
      <SUMME>1687.50</SUMME>
    </E1EDS01>
  </IDOC>
</INVOIC02>`,
  },
  {
    id: "s4-mm-purchaseorder",
    name: "Purchase Order (ORDERS05 - MM)",
    description: "Outbound purchase order IDoc for procurement with vendor and material data",
    module: "mm",
    scenario: "Procure to Pay",
    messageType: "ORDERS05",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["purchase-order", "idoc", "p2p", "procurement"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<ORDERS05>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000030</DOCNUM>
      <IDOCTYP>ORDERS05</IDOCTYP>
      <MESTYP>ORDERS</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
      <RCVPRT>LI</RCVPRT>
      <RCVPRN>VENDOR001</RCVPRN>
    </EDI_DC40>
    <E1EDK01 SEGMENT="1">
      <ACTION>000</ACTION>
      <CURCY>EUR</CURCY>
      <BSART>NB</BSART>
      <BELNR>4500001000</BELNR>
    </E1EDK01>
    <E1EDK14 SEGMENT="1">
      <QUALF>001</QUALF>
      <ORGID>1000</ORGID>
    </E1EDK14>
    <E1EDKA1 SEGMENT="1">
      <PARVW>LF</PARVW>
      <PARTN>0000002000</PARTN>
      <NAME1>Global Parts Supplier GmbH</NAME1>
    </E1EDKA1>
    <E1EDP01 SEGMENT="1">
      <POSEX>00010</POSEX>
      <MENGE>500.000</MENGE>
      <MENEE>EA</MENEE>
      <E1EDP19 SEGMENT="1">
        <QUALF>002</QUALF>
        <IDTNR>RAW-MAT-001</IDTNR>
      </E1EDP19>
      <E1EDP20 SEGMENT="1">
        <WMENG>001</WMENG>
        <EDATU>2025-04-01</EDATU>
      </E1EDP20>
      <E1EDPS1 SEGMENT="1">
        <KSCHL>PB00</KSCHL>
        <KBETR>15.50</KBETR>
        <KOEIN>EUR</KOEIN>
      </E1EDPS1>
    </E1EDP01>
  </IDOC>
</ORDERS05>`,
  },
  {
    id: "s4-mm-goodsreceipt",
    name: "Goods Receipt (MBGMCR03)",
    description: "Material document posting for goods receipt against purchase order",
    module: "mm",
    scenario: "Procure to Pay",
    messageType: "MBGMCR.MBGMCR03",
    direction: "Inbound",
    format: "IDoc XML",
    tags: ["goods-receipt", "idoc", "p2p", "inventory"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<MBGMCR03>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000040</DOCNUM>
      <IDOCTYP>MBGMCR03</IDOCTYP>
      <MESTYP>MBGMCR</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>WMSSYSTEM</SNDPRN>
      <RCVPRT>LS</RCVPRT>
      <RCVPRN>S4HCLNT100</RCVPRN>
    </EDI_DC40>
    <E1BP2017_GM_HEAD_01 SEGMENT="1">
      <PSTNG_DATE>20250401</PSTNG_DATE>
      <DOC_DATE>20250401</DOC_DATE>
      <REF_DOC_NO>ASN-2025-0050</REF_DOC_NO>
      <HEADER_TXT>GR against PO 4500001000</HEADER_TXT>
    </E1BP2017_GM_HEAD_01>
    <E1BP2017_GM_ITEM_CREATE SEGMENT="1">
      <MATERIAL>RAW-MAT-001</MATERIAL>
      <PLANT>1000</PLANT>
      <STGE_LOC>0001</STGE_LOC>
      <MOVE_TYPE>101</MOVE_TYPE>
      <ENTRY_QNT>500.000</ENTRY_QNT>
      <ENTRY_UOM>EA</ENTRY_UOM>
      <PO_NUMBER>4500001000</PO_NUMBER>
      <PO_ITEM>00010</PO_ITEM>
      <MVT_IND>B</MVT_IND>
    </E1BP2017_GM_ITEM_CREATE>
  </IDOC>
</MBGMCR03>`,
  },
  {
    id: "s4-mm-matmas-create",
    name: "Material Master Create (MATMAS05)",
    description: "Material master data distribution for new material with views",
    module: "mm",
    scenario: "Master Data",
    messageType: "MATMAS05",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["material", "master-data", "idoc"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<MATMAS05>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000050</DOCNUM>
      <IDOCTYP>MATMAS05</IDOCTYP>
      <MESTYP>MATMAS</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
      <RCVPRT>LS</RCVPRT>
      <RCVPRN>TARGETSYS</RCVPRN>
    </EDI_DC40>
    <E1MARAM SEGMENT="1">
      <MSGFN>009</MSGFN>
      <MATNR>FG-WIDGET-100</MATNR>
      <MBRSH>M</MBRSH>
      <MTART>FERT</MTART>
      <MEINS>EA</MEINS>
      <BRGEW>2.500</BRGEW>
      <NTGEW>2.100</NTGEW>
      <GEWEI>KG</GEWEI>
      <VOLUM>0.005</VOLUM>
      <VOLEH>M3</VOLEH>
      <E1MAKTM SEGMENT="1">
        <MSGFN>009</MSGFN>
        <SPRAS>E</SPRAS>
        <MAKTX>Industrial Widget Type A</MAKTX>
      </E1MAKTM>
      <E1MAKTM SEGMENT="1">
        <MSGFN>009</MSGFN>
        <SPRAS>D</SPRAS>
        <MAKTX>Industrie-Widget Typ A</MAKTX>
      </E1MAKTM>
      <E1MARCM SEGMENT="1">
        <MSGFN>009</MSGFN>
        <WERKS>1000</WERKS>
        <LADGR>0001</LADGR>
        <PRCTR>PC-1000</PRCTR>
        <DISPO>001</DISPO>
        <DISMM>PD</DISMM>
      </E1MARCM>
      <E1MARMM SEGMENT="1">
        <MSGFN>009</MSGFN>
        <MEINH>CS</MEINH>
        <UMREZ>12</UMREZ>
        <UMREN>1</UMREN>
      </E1MARMM>
    </E1MARAM>
  </IDOC>
</MATMAS05>`,
  },
  {
    id: "s4-fi-payment-advice",
    name: "Payment Advice (REMADV)",
    description: "Payment remittance advice with invoice references and amounts",
    module: "fi",
    scenario: "Procure to Pay",
    messageType: "REMADV.PEXR2002",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["payment", "remittance", "idoc", "fi", "p2p"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<PEXR2002>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000060</DOCNUM>
      <IDOCTYP>PEXR2002</IDOCTYP>
      <MESTYP>REMADV</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
    </EDI_DC40>
    <E1IDKU1 SEGMENT="1">
      <BELNR>0100000001</BELNR>
      <DATUM>20250410</DATUM>
      <WAERS>USD</WAERS>
    </E1IDKU1>
    <E1IDKU5 SEGMENT="1">
      <PARVW>AG</PARVW>
      <PARTN>1000</PARTN>
      <NAME1>Acme Industries</NAME1>
    </E1IDKU5>
    <E1IDPU1 SEGMENT="1">
      <BELNR>90000100500</BELNR>
      <DATUM>20250325</DATUM>
      <WRBTR>22500.00</WRBTR>
      <WAERS>USD</WAERS>
      <SHKZG>S</SHKZG>
    </E1IDPU1>
    <E1IDPU1 SEGMENT="1">
      <BELNR>90000100501</BELNR>
      <DATUM>20250326</DATUM>
      <WRBTR>8750.00</WRBTR>
      <WAERS>USD</WAERS>
      <SHKZG>S</SHKZG>
    </E1IDPU1>
    <E1IDSU1 SEGMENT="1">
      <QUALF>001</QUALF>
      <SUMME>31250.00</SUMME>
      <WAERS>USD</WAERS>
    </E1IDSU1>
  </IDOC>
</PEXR2002>`,
  },
  {
    id: "s4-fi-glposting",
    name: "GL Account Posting (ACC_DOCUMENT)",
    description: "General ledger document posting via S/4HANA OData API",
    module: "fi",
    scenario: "Record to Report",
    messageType: "ACC_DOCUMENT",
    direction: "Inbound",
    format: "OData JSON",
    tags: ["gl-posting", "odata", "fi", "r2r"],
    payload: `{
  "CompanyCode": "1000",
  "DocumentDate": "2025-04-15",
  "PostingDate": "2025-04-15",
  "DocumentType": "SA",
  "DocumentHeaderText": "Monthly accrual posting",
  "DocumentCurrency": "USD",
  "to_Item": [
    {
      "GLAccount": "0000400000",
      "DebitCreditCode": "S",
      "AmountInTransactionCurrency": "5000.00",
      "CostCenter": "CC-1000",
      "ProfitCenter": "PC-1000",
      "ItemText": "Consulting services accrual"
    },
    {
      "GLAccount": "0000210000",
      "DebitCreditCode": "H",
      "AmountInTransactionCurrency": "5000.00",
      "ItemText": "Accrued expenses"
    }
  ]
}`,
  },
  {
    id: "s4-bp-customer-create",
    name: "Business Partner - Customer (DEBMAS07)",
    description: "Customer master data distribution as business partner with sales area data",
    module: "bp",
    scenario: "Master Data",
    messageType: "DEBMAS07",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["customer", "business-partner", "master-data", "idoc"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<DEBMAS07>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000070</DOCNUM>
      <IDOCTYP>DEBMAS07</IDOCTYP>
      <MESTYP>DEBMAS</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
    </EDI_DC40>
    <E1KNA1M SEGMENT="1">
      <MSGFN>009</MSGFN>
      <KUNNR>0000001000</KUNNR>
      <ANRED>Company</ANRED>
      <NAME1>Acme Industries Inc</NAME1>
      <SORTL>ACME</SORTL>
      <STRAS>123 Commerce Drive</STRAS>
      <ORT01>San Francisco</ORT01>
      <REGIO>CA</REGIO>
      <PSTLZ>94105</PSTLZ>
      <LAND1>US</LAND1>
      <TELF1>+1-415-555-0100</TELF1>
      <TELFX>+1-415-555-0101</TELFX>
      <SPRAS>E</SPRAS>
      <E1KNVVM SEGMENT="1">
        <MSGFN>009</MSGFN>
        <VKORG>1000</VKORG>
        <VTWEG>10</VTWEG>
        <SPART>00</SPART>
        <WAERS>USD</WAERS>
        <KZAZU>X</KZAZU>
        <INCO1>FOB</INCO1>
        <INCO2>Destination</INCO2>
        <ZTERM>NT30</ZTERM>
      </E1KNVVM>
      <E1KNB1M SEGMENT="1">
        <MSGFN>009</MSGFN>
        <BUKRS>1000</BUKRS>
        <AKONT>0000140000</AKONT>
        <ZTERM>NT30</ZTERM>
      </E1KNB1M>
    </E1KNA1M>
  </IDOC>
</DEBMAS07>`,
  },
  {
    id: "s4-bp-vendor-create",
    name: "Business Partner - Vendor (CREMAS05)",
    description: "Vendor master data distribution with purchasing and company code data",
    module: "bp",
    scenario: "Master Data",
    messageType: "CREMAS05",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["vendor", "supplier", "business-partner", "master-data", "idoc"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<CREMAS05>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000080</DOCNUM>
      <IDOCTYP>CREMAS05</IDOCTYP>
      <MESTYP>CREMAS</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
    </EDI_DC40>
    <E1LFA1M SEGMENT="1">
      <MSGFN>009</MSGFN>
      <LIFNR>0000002000</LIFNR>
      <ANRED>Company</ANRED>
      <NAME1>Global Parts Supplier GmbH</NAME1>
      <SORTL>GPARTS</SORTL>
      <STRAS>Industriestr. 42</STRAS>
      <ORT01>Munich</ORT01>
      <PSTLZ>80331</PSTLZ>
      <LAND1>DE</LAND1>
      <SPRAS>D</SPRAS>
      <TELF1>+49-89-555-0100</TELF1>
      <E1LFM1M SEGMENT="1">
        <MSGFN>009</MSGFN>
        <EKORG>1000</EKORG>
        <WAERS>EUR</WAERS>
        <ZTERM>NT60</ZTERM>
        <INCO1>CIF</INCO1>
        <INCO2>Destination Port</INCO2>
        <WEBRE>X</WEBRE>
      </E1LFM1M>
      <E1LFB1M SEGMENT="1">
        <MSGFN>009</MSGFN>
        <BUKRS>1000</BUKRS>
        <AKONT>0000210000</AKONT>
        <ZTERM>NT60</ZTERM>
      </E1LFB1M>
    </E1LFA1M>
  </IDOC>
</CREMAS05>`,
  },
  {
    id: "s4-hr-employee-master",
    name: "Employee Master (HRMD_A07)",
    description: "HR master data distribution with organizational assignment and personal data",
    module: "hr",
    scenario: "Hire to Retire",
    messageType: "HRMD_A07",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["employee", "hr", "master-data", "idoc", "h2r"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<HRMD_A07>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000090</DOCNUM>
      <IDOCTYP>HRMD_A07</IDOCTYP>
      <MESTYP>HRMD_A</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
    </EDI_DC40>
    <E1PLOGI SEGMENT="1">
      <OTYPE>P</OTYPE>
      <OBJID>00100500</OBJID>
      <BEGDA>20250101</BEGDA>
      <ENDDA>99991231</ENDDA>
      <E1PITYP SEGMENT="1">
        <INFTY>0001</INFTY>
        <E1P0001 SEGMENT="1">
          <BUKRS>1000</BUKRS>
          <PERSG>1</PERSG>
          <PERSK>U1</PERSK>
          <WERKS>1000</WERKS>
          <BTRTL>0001</BTRTL>
          <ORGEH>50000100</ORGEH>
          <PLANS>50000200</PLANS>
          <STELL>50000300</STELL>
          <KOSTL>CC-1000</KOSTL>
        </E1P0001>
      </E1PITYP>
      <E1PITYP SEGMENT="1">
        <INFTY>0002</INFTY>
        <E1P0002 SEGMENT="1">
          <NACHN>Mueller</NACHN>
          <VORNA>Thomas</VORNA>
          <GBDAT>19900315</GBDAT>
          <SPRSL>EN</SPRSL>
          <ANZKD>0</ANZKD>
          <NATIO>DE</NATIO>
        </E1P0002>
      </E1PITYP>
    </E1PLOGI>
  </IDOC>
</HRMD_A07>`,
  },
  {
    id: "s4-pp-prodorder-create",
    name: "Production Order Confirmation (LOIPRO01)",
    description: "Production order confirmation with operation and component data",
    module: "pp",
    scenario: "Plan to Produce",
    messageType: "LOIPRO.LOIPRO01",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["production", "manufacturing", "idoc", "pp"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<LOIPRO01>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000100</DOCNUM>
      <IDOCTYP>LOIPRO01</IDOCTYP>
      <MESTYP>LOIPRO</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
    </EDI_DC40>
    <E1ORHDR SEGMENT="1">
      <AUFNR>000001000500</AUFNR>
      <AUART>PP01</AUART>
      <MATNR>FG-WIDGET-100</MATNR>
      <WERKS>1000</WERKS>
      <GAMNG>1000.000</GAMNG>
      <GMEIN>EA</GMEIN>
      <GSTRP>20250401</GSTRP>
      <GLTRP>20250415</GLTRP>
      <E1OROPR SEGMENT="1">
        <VORNR>0010</VORNR>
        <LTXA1>Assembly Operation</LTXA1>
        <ARBPL>ASMLINE01</ARBPL>
        <WERKS>1000</WERKS>
        <BMSCH>1000.000</BMSCH>
        <VGE01>MIN</VGE01>
        <VGW01>5.000</VGW01>
      </E1OROPR>
      <E1OROPR SEGMENT="1">
        <VORNR>0020</VORNR>
        <LTXA1>Quality Check</LTXA1>
        <ARBPL>QCSTATION</ARBPL>
        <WERKS>1000</WERKS>
        <BMSCH>1000.000</BMSCH>
        <VGE01>MIN</VGE01>
        <VGW01>2.000</VGW01>
      </E1OROPR>
      <E1ORCOM SEGMENT="1">
        <POSNR>0010</POSNR>
        <MATNR>RAW-MAT-001</MATNR>
        <WERKS>1000</WERKS>
        <LGORT>0001</LGORT>
        <BDMNG>2000.000</BDMNG>
        <MEINS>EA</MEINS>
      </E1ORCOM>
    </E1ORHDR>
  </IDOC>
</LOIPRO01>`,
  },
  {
    id: "s4-qm-inspection-lot",
    name: "Quality Inspection Lot (QMELIA01)",
    description: "Quality inspection results with characteristics and defect data",
    module: "qm",
    scenario: "Quality Management",
    messageType: "QMELIA.QMELIA01",
    direction: "Inbound",
    format: "IDoc XML",
    tags: ["quality", "inspection", "idoc", "qm"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<QMELIA01>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000110</DOCNUM>
      <IDOCTYP>QMELIA01</IDOCTYP>
      <MESTYP>QMELIA</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>LABSYSTEM</SNDPRN>
      <RCVPRT>LS</RCVPRT>
      <RCVPRN>S4HCLNT100</RCVPRN>
    </EDI_DC40>
    <E1QMELIA SEGMENT="1">
      <PRUEFLOS>0000100001</PRUEFLOS>
      <MATNR>RAW-MAT-001</MATNR>
      <WERKS>1000</WERKS>
      <CHARG>BATCH2025A</CHARG>
      <E1QMELI SEGMENT="1">
        <VORNR>0010</VORNR>
        <VERWMERKM>DIMENSION_L</VERWMERKM>
        <KURZTEXT>Length Check</KURZTEXT>
        <ERGEBNIS>100.5</ERGEBNIS>
        <TOLERANZ_U>99.0</TOLERANZ_U>
        <TOLERANZ_O>101.0</TOLERANZ_O>
        <BEWERTG>A</BEWERTG>
      </E1QMELI>
      <E1QMELI SEGMENT="1">
        <VORNR>0020</VORNR>
        <VERWMERKM>WEIGHT</VERWMERKM>
        <KURZTEXT>Weight Check</KURZTEXT>
        <ERGEBNIS>2.48</ERGEBNIS>
        <TOLERANZ_U>2.40</TOLERANZ_U>
        <TOLERANZ_O>2.60</TOLERANZ_O>
        <BEWERTG>A</BEWERTG>
      </E1QMELI>
    </E1QMELIA>
  </IDOC>
</QMELIA01>`,
  },
  {
    id: "s4-wm-transfer-order",
    name: "Warehouse Transfer Order (WMTORD01)",
    description: "Transfer order for stock movement between storage bins",
    module: "wm",
    scenario: "Warehouse Management",
    messageType: "WMTORD.WMTORD01",
    direction: "Outbound",
    format: "IDoc XML",
    tags: ["warehouse", "transfer-order", "idoc", "wm"],
    payload: `<?xml version="1.0" encoding="UTF-8"?>
<WMTORD01>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>100</MANDT>
      <DOCNUM>0000000100000120</DOCNUM>
      <IDOCTYP>WMTORD01</IDOCTYP>
      <MESTYP>WMTORD</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>S4HCLNT100</SNDPRN>
    </EDI_DC40>
    <E1LTORH SEGMENT="1">
      <LGNUM>100</LGNUM>
      <TANUM>0000001000</TANUM>
      <TRART>L</TRART>
      <E1LTORI SEGMENT="1">
        <TAPOS>0001</TAPOS>
        <MATNR>FG-WIDGET-100</MATNR>
        <WERKS>1000</WERKS>
        <LGORT>0001</LGORT>
        <VSOLM>50.000</VSOLM>
        <MEINS>EA</MEINS>
        <VLTYP>001</VLTYP>
        <VLPLA>01-01-01</VLPLA>
        <NLTYP>002</NLTYP>
        <NLPLA>02-03-05</NLPLA>
        <CHARG>BATCH2025A</CHARG>
      </E1LTORI>
    </E1LTORH>
  </IDOC>
</WMTORD01>`,
  },
  {
    id: "s4-sd-odata-salesorder",
    name: "Sales Order Create (OData V4)",
    description: "S/4HANA Sales Order creation via OData V4 API (A_SalesOrder)",
    module: "sd",
    scenario: "Order to Cash",
    messageType: "A_SalesOrder",
    direction: "Inbound",
    format: "OData JSON",
    tags: ["sales-order", "odata", "rest", "api", "o2c"],
    payload: `{
  "SalesOrderType": "OR",
  "SalesOrganization": "1000",
  "DistributionChannel": "10",
  "OrganizationDivision": "00",
  "SoldToParty": "1000",
  "PurchaseOrderByCustomer": "PO-EXT-2025-001",
  "CustomerPaymentTerms": "NT30",
  "RequestedDeliveryDate": "2025-04-15",
  "to_Item": [
    {
      "SalesOrderItem": "10",
      "Material": "FG-WIDGET-100",
      "RequestedQuantity": "100",
      "RequestedQuantityUnit": "EA",
      "ItemCategory": "TAN",
      "to_PricingElement": [
        {
          "ConditionType": "ZPR0",
          "ConditionRateValue": "100.00",
          "ConditionCurrency": "USD"
        }
      ]
    },
    {
      "SalesOrderItem": "20",
      "Material": "FG-WIDGET-200",
      "RequestedQuantity": "50",
      "RequestedQuantityUnit": "EA",
      "ItemCategory": "TAN"
    }
  ],
  "to_Partner": [
    {
      "PartnerFunction": "AG",
      "Customer": "1000"
    },
    {
      "PartnerFunction": "WE",
      "Customer": "1001"
    }
  ]
}`,
  },
  {
    id: "s4-bp-odata-create",
    name: "Business Partner Create (OData)",
    description: "Create business partner via S/4HANA OData API (A_BusinessPartner)",
    module: "bp",
    scenario: "Master Data",
    messageType: "A_BusinessPartner",
    direction: "Inbound",
    format: "OData JSON",
    tags: ["business-partner", "odata", "rest", "api", "master-data"],
    payload: `{
  "BusinessPartnerCategory": "2",
  "BusinessPartnerGrouping": "BP01",
  "OrganizationBPName1": "TechNova Solutions Ltd",
  "SearchTerm1": "TECHNOVA",
  "BusinessPartnerIsBlocked": false,
  "Language": "EN",
  "to_BusinessPartnerAddress": [
    {
      "Country": "US",
      "Region": "CA",
      "CityName": "San Jose",
      "StreetName": "789 Innovation Way",
      "PostalCode": "95134",
      "to_PhoneNumber": [
        {
          "PhoneNumber": "+1-408-555-0300",
          "IsDefaultPhoneNumber": true
        }
      ],
      "to_EmailAddress": [
        {
          "EmailAddress": "contact@technova.example.com",
          "IsDefaultEmailAddress": true
        }
      ]
    }
  ],
  "to_BusinessPartnerRole": [
    {
      "BusinessPartnerRole": "FLCU00"
    },
    {
      "BusinessPartnerRole": "FLVN00"
    }
  ]
}`,
  },
];

export function parseDesignSpec(content: string): DesignSpecTestCase[] {
  const cases: DesignSpecTestCase[] = [];
  let counter = 0;

  const lines = content.split("\n");
  const sections: { title: string; body: string[] }[] = [];
  let currentSection: { title: string; body: string[] } | null = null;

  for (const line of lines) {
    const headerMatch = line.match(/^#{1,3}\s+(.+)/);
    if (headerMatch) {
      if (currentSection) sections.push(currentSection);
      currentSection = { title: headerMatch[1].trim(), body: [] };
    } else if (currentSection) {
      currentSection.body.push(line);
    }
  }
  if (currentSection) sections.push(currentSection);

  if (sections.length === 0) {
    const blocks = content.split(/\n{2,}/);
    for (const block of blocks) {
      const trimmed = block.trim();
      if (trimmed.length < 10) continue;
      sections.push({ title: trimmed.split("\n")[0].replace(/^[-*•]\s*/, "").trim(), body: trimmed.split("\n").slice(1) });
    }
  }

  for (const section of sections) {
    const body = section.body.join("\n");
    const lowerTitle = section.title.toLowerCase();
    const lowerBody = body.toLowerCase();

    const interfacePatterns = [
      { re: /(?:source|from)\s*(?:system)?[:\s]*(\w[\w\s/]*?)(?:\s*(?:→|->|to|=>)\s*)(\w[\w\s/]*)/i, dir: "outbound" },
      { re: /(?:send|replicate|distribute|sync|push)\s+.*?(?:from|out\s+of)\s+(\w+)/i, dir: "outbound" },
      { re: /(?:receive|ingest|import|pull|load)\s+.*?(?:into|to)\s+(\w+)/i, dir: "inbound" },
    ];

    let sourceSystem = "Source System";
    let targetSystem = "Target System";
    let direction: "Outbound" | "Inbound" | "Bidirectional" = "Outbound";

    for (const pat of interfacePatterns) {
      const m = body.match(pat.re) || section.title.match(pat.re);
      if (m) {
        if (m[2]) {
          sourceSystem = m[1].trim();
          targetSystem = m[2].trim();
        } else {
          sourceSystem = m[1].trim();
        }
        direction = pat.dir === "inbound" ? "Inbound" : "Outbound";
        break;
      }
    }

    const messageTypes: string[] = [];
    const idocMatch = body.match(/\b((?:ORDERS|MATMAS|INVOIC|DEBMAS|CREMAS|DELVRY|DESADV|REMADV|HRMD_A|LOIPRO|QMELIA|WMTORD|MBGMCR|PEXR)\d*)\b/gi);
    if (idocMatch) messageTypes.push(...idocMatch);

    const objectMatch = body.match(/\b(sales\s*order|purchase\s*order|invoice|material|customer|vendor|employee|delivery|payment|business\s*partner|cost\s*center|profit\s*center|journal\s*entry|gl\s*posting)/gi);
    if (objectMatch) {
      for (const obj of objectMatch) {
        const normalized = obj.replace(/\s+/g, " ").trim();
        if (!messageTypes.some(m => m.toLowerCase() === normalized.toLowerCase())) {
          messageTypes.push(normalized);
        }
      }
    }

    if (messageTypes.length === 0 && (lowerTitle.includes("interface") || lowerTitle.includes("integration") || lowerBody.includes("message") || lowerBody.includes("payload"))) {
      messageTypes.push(section.title.replace(/[^a-zA-Z0-9\s_-]/g, "").trim());
    }

    const isXml = lowerBody.includes("xml") || lowerBody.includes("idoc") || lowerBody.includes("soap") || lowerBody.includes("wsdl");
    const isJson = lowerBody.includes("json") || lowerBody.includes("odata") || lowerBody.includes("rest api");
    const format = isJson ? "JSON" : isXml ? "XML" : "XML";

    const fields = extractFieldsFromSpec(body);

    for (const msgType of messageTypes) {
      counter++;
      const payload = format === "JSON"
        ? generateJsonPayloadFromFields(fields, msgType)
        : generateXmlPayloadFromFields(fields, msgType);

      cases.push({
        id: `spec-tc-${counter}`,
        name: `${section.title} - ${msgType}`,
        description: `Auto-generated from design spec: ${section.title}`,
        scenario: section.title,
        sourceSystem,
        targetSystem,
        messageType: msgType,
        format,
        payload,
        tags: extractTags(section.title, body),
      });
    }

    if (messageTypes.length === 0 && (lowerTitle.includes("interface") || lowerTitle.includes("integration") || lowerTitle.includes("message") || lowerTitle.includes("api"))) {
      counter++;
      const payload = format === "JSON"
        ? generateJsonPayloadFromFields(fields, section.title)
        : generateXmlPayloadFromFields(fields, section.title);

      cases.push({
        id: `spec-tc-${counter}`,
        name: `${section.title} - Test Case`,
        description: `Auto-generated from design spec section: ${section.title}`,
        scenario: section.title,
        sourceSystem,
        targetSystem,
        messageType: section.title,
        format,
        payload,
        tags: extractTags(section.title, body),
      });
    }
  }

  return cases;
}

function extractFieldsFromSpec(text: string): { name: string; type: string; sample: string }[] {
  const fields: { name: string; type: string; sample: string }[] = [];
  const fieldPatterns = [
    /[-*•]\s*(\w[\w\s]*?)(?:\s*[:(])\s*(string|number|integer|decimal|date|boolean|text|varchar|char|int)\)?/gi,
    /\|\s*(\w+)\s*\|\s*(\w+)\s*\|/g,
    /(\w+(?:_\w+)*)\s*(?:=|:)\s*["']?([^"'\n,;]+)["']?/g,
  ];

  for (const pat of fieldPatterns) {
    let m;
    while ((m = pat.exec(text)) !== null) {
      const name = m[1].trim().replace(/\s+/g, "_");
      if (name.length > 1 && name.length < 50 && !["the", "and", "for", "from", "with", "this", "that"].includes(name.toLowerCase())) {
        const type = m[2]?.trim() || "string";
        fields.push({ name, type, sample: sampleForFieldType(name, type) });
      }
      if (fields.length >= 20) break;
    }
  }

  if (fields.length === 0) {
    const words = text.match(/\b[A-Z][a-z]+(?:[A-Z][a-z]+)+\b/g);
    if (words) {
      const unique = [...new Set(words)].slice(0, 8);
      for (const w of unique) {
        fields.push({ name: w, type: "string", sample: `Sample_${w}` });
      }
    }
  }

  return fields;
}

function sampleForFieldType(name: string, type: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("date")) return "2025-04-15";
  if (lower.includes("amount") || lower.includes("price") || lower.includes("total")) return "1250.00";
  if (lower.includes("quantity") || lower.includes("qty")) return "100";
  if (lower.includes("id") || lower.includes("number")) return "100001";
  if (lower.includes("name")) return "Sample Name";
  if (lower.includes("email")) return "user@example.com";
  if (lower.includes("phone")) return "+1-555-0100";
  if (lower.includes("status")) return "Active";
  if (lower.includes("currency")) return "USD";
  if (lower.includes("country")) return "US";
  if (type.toLowerCase().includes("int") || type.toLowerCase().includes("number")) return "100";
  if (type.toLowerCase().includes("decimal") || type.toLowerCase().includes("float")) return "99.99";
  if (type.toLowerCase().includes("bool")) return "true";
  if (type.toLowerCase().includes("date")) return "2025-04-15";
  return `Sample_${name}`;
}

function generateJsonPayloadFromFields(fields: { name: string; type: string; sample: string }[], messageType: string): string {
  const obj: Record<string, any> = {
    messageType: messageType,
    timestamp: new Date().toISOString(),
  };
  if (fields.length > 0) {
    for (const f of fields) {
      const val = f.type.toLowerCase().includes("int") || f.type.toLowerCase().includes("number")
        ? Number(f.sample) || 0
        : f.type.toLowerCase().includes("bool")
          ? f.sample === "true"
          : f.sample;
      obj[f.name] = val;
    }
  } else {
    obj["Id"] = "REC-001";
    obj["Name"] = "Sample Record";
    obj["Status"] = "Active";
    obj["CreatedDate"] = "2025-04-15";
  }
  return JSON.stringify(obj, null, 2);
}

function generateXmlPayloadFromFields(fields: { name: string; type: string; sample: string }[], messageType: string): string {
  const rootName = messageType.replace(/[^a-zA-Z0-9_]/g, "_").replace(/_+/g, "_");
  const lines = [`<?xml version="1.0" encoding="UTF-8"?>`, `<${rootName}>`];
  lines.push(`  <Header>`);
  lines.push(`    <MessageType>${messageType}</MessageType>`);
  lines.push(`    <Timestamp>${new Date().toISOString()}</Timestamp>`);
  lines.push(`  </Header>`);
  lines.push(`  <Data>`);
  if (fields.length > 0) {
    for (const f of fields) {
      lines.push(`    <${f.name}>${f.sample}</${f.name}>`);
    }
  } else {
    lines.push(`    <Id>REC-001</Id>`);
    lines.push(`    <Name>Sample Record</Name>`);
    lines.push(`    <Status>Active</Status>`);
    lines.push(`    <CreatedDate>2025-04-15</CreatedDate>`);
  }
  lines.push(`  </Data>`);
  lines.push(`</${rootName}>`);
  return lines.join("\n");
}

function extractTags(title: string, body: string): string[] {
  const tags: string[] = [];
  const combined = (title + " " + body).toLowerCase();
  const tagKeywords: Record<string, string> = {
    "sales order": "sales-order",
    "purchase order": "purchase-order",
    "invoice": "invoice",
    "material": "material",
    "customer": "customer",
    "vendor": "vendor",
    "employee": "employee",
    "delivery": "delivery",
    "payment": "payment",
    "master data": "master-data",
    "idoc": "idoc",
    "odata": "odata",
    "rest": "rest",
    "soap": "soap",
    "batch": "batch",
    "real-time": "real-time",
    "async": "async",
  };
  for (const [keyword, tag] of Object.entries(tagKeywords)) {
    if (combined.includes(keyword)) tags.push(tag);
  }
  return tags.length > 0 ? tags : ["integration"];
}
