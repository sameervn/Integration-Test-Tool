export interface DataFormat {
  id: string;
  name: string;
  description: string;
  protocol: string;
}

export interface SystemDefinition {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  description: string;
  payloadFormat: "xml" | "json" | "csv" | "text";
  dataFormats: DataFormat[];
  samplePayloads: SamplePayload[];
}

export interface SamplePayload {
  id: string;
  name: string;
  description: string;
  content: string;
  messageType: string;
  dataFormatId?: string;
}

export interface SimulationStep {
  id: string;
  label: string;
  status: "pending" | "running" | "success" | "error";
  detail: string;
  timestamp?: number;
  payload?: string;
  stepType?: "middleware";
}

export const systems: SystemDefinition[] = [
  {
    id: "sap-erp",
    name: "SAP ERP",
    category: "ERP",
    icon: "S",
    color: "bg-blue-600",
    description: "SAP ERP system using IDoc and BAPI interfaces",
    payloadFormat: "xml",
    dataFormats: [
      { id: "sap-idoc", name: "IDoc", description: "Intermediate Document for EDI/ALE", protocol: "ALE/RFC" },
      { id: "sap-bapi", name: "BAPI/RFC", description: "Business API via Remote Function Call", protocol: "RFC/SOAP" },
      { id: "sap-odata", name: "OData", description: "SAP Gateway OData REST services", protocol: "REST/HTTP" },
      { id: "sap-proxy", name: "Proxy/ABAP", description: "ABAP Proxy for PI/PO messaging", protocol: "XI/SOAP" },
      { id: "sap-rest", name: "REST API", description: "SAP S/4HANA REST/JSON APIs", protocol: "REST/HTTPS" },
    ],
    samplePayloads: [
      {
        id: "sap-orders01",
        name: "Sales Order (ORDERS01)",
        description: "IDoc for sales order creation",
        messageType: "ORDERS01",
        dataFormatId: "sap-idoc",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<ORDERS01>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>800</MANDT>
      <DOCNUM>0000000001234567</DOCNUM>
      <IDOCTYP>ORDERS01</IDOCTYP>
      <MESTYP>ORDERS</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>SENDER01</SNDPRN>
      <RCVPRT>LS</RCVPRT>
      <RCVPRN>RECEIVER01</RCVPRN>
    </EDI_DC40>
    <E1EDK01 SEGMENT="1">
      <ACTION>000</ACTION>
      <CURCY>USD</CURCY>
      <BSART>NB</BSART>
    </E1EDK01>
    <E1EDK14 SEGMENT="1">
      <QUESSION>001</QUESSION>
      <ORGID>SALES_ORG_01</ORGID>
    </E1EDK14>
    <E1EDP01 SEGMENT="1">
      <POSEX>000010</POSEX>
      <MENGE>100</MENGE>
      <MENEE>EA</MENEE>
      <E1EDP19 SEGMENT="1">
        <QUESSION>002</QUESSION>
        <IDTNR>MAT-001</IDTNR>
      </E1EDP19>
    </E1EDP01>
  </IDOC>
</ORDERS01>`,
      },
      {
        id: "sap-matmas05",
        name: "Material Master (MATMAS05)",
        description: "IDoc for material master distribution",
        messageType: "MATMAS05",
        dataFormatId: "sap-idoc",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<MATMAS05>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <MANDT>800</MANDT>
      <DOCNUM>0000000002345678</DOCNUM>
      <IDOCTYP>MATMAS05</IDOCTYP>
      <MESTYP>MATMAS</MESTYP>
      <SNDPRT>LS</SNDPRT>
      <SNDPRN>SAPCLNT800</SNDPRN>
    </EDI_DC40>
    <E1MARAM SEGMENT="1">
      <MATNR>MAT-001</MATNR>
      <MBRSH>M</MBRSH>
      <MTART>FERT</MTART>
      <MEINS>EA</MEINS>
      <BRGEW>1.500</BRGEW>
      <NTGEW>1.200</NTGEW>
      <GEWEI>KG</GEWEI>
      <E1MAKTM SEGMENT="1">
        <MSGFN>005</MSGFN>
        <SPRAS>E</SPRAS>
        <MAKTX>Finished Product A</MAKTX>
      </E1MAKTM>
    </E1MARAM>
  </IDOC>
</MATMAS05>`,
      },
      {
        id: "sap-invoic02",
        name: "Invoice (INVOIC02)",
        description: "IDoc for invoice processing",
        messageType: "INVOIC02",
        dataFormatId: "sap-idoc",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<INVOIC02>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <TABNAM>EDI_DC40</TABNAM>
      <DOCNUM>0000000003456789</DOCNUM>
      <IDOCTYP>INVOIC02</IDOCTYP>
      <MESTYP>INVOIC</MESTYP>
    </EDI_DC40>
    <E1EDK01 SEGMENT="1">
      <CURCY>USD</CURCY>
      <ZESSION>INV-2025-001</ZESSION>
    </E1EDK01>
    <E1EDP01 SEGMENT="1">
      <POSEX>000010</POSEX>
      <MENGE>50</MENGE>
      <MENEE>EA</MENEE>
      <VPREI>29.99</VPREI>
      <NETWR>1499.50</NETWR>
    </E1EDP01>
  </IDOC>
</INVOIC02>`,
      },
    ],
  },
  {
    id: "salesforce",
    name: "Salesforce",
    category: "CRM",
    icon: "SF",
    color: "bg-sky-500",
    description: "Salesforce CRM platform via REST/SOAP API",
    payloadFormat: "json",
    dataFormats: [
      { id: "sf-rest", name: "REST API", description: "Salesforce REST API (sObject)", protocol: "REST/HTTPS" },
      { id: "sf-soap", name: "SOAP API", description: "Salesforce Enterprise/Partner SOAP API", protocol: "SOAP/HTTPS" },
      { id: "sf-bulk", name: "Bulk API", description: "Salesforce Bulk API 2.0 for large data loads", protocol: "REST/HTTPS" },
      { id: "sf-streaming", name: "Streaming/CDC", description: "Change Data Capture & Platform Events", protocol: "CometD/HTTPS" },
      { id: "sf-composite", name: "Composite", description: "Composite API for multi-step operations", protocol: "REST/HTTPS" },
    ],
    samplePayloads: [
      {
        id: "sf-account",
        name: "Account",
        description: "Salesforce Account object",
        messageType: "Account",
        dataFormatId: "sf-rest",
        content: `{
  "attributes": {
    "type": "Account",
    "referenceId": "AccountRef1"
  },
  "Name": "Acme Corporation",
  "AccountNumber": "ACC-001",
  "Industry": "Technology",
  "Type": "Customer - Direct",
  "BillingStreet": "123 Main Street",
  "BillingCity": "San Francisco",
  "BillingState": "CA",
  "BillingPostalCode": "94105",
  "BillingCountry": "US",
  "Phone": "+1-415-555-0100",
  "Website": "https://acme.example.com",
  "NumberOfEmployees": 500,
  "AnnualRevenue": 50000000
}`,
      },
      {
        id: "sf-opportunity",
        name: "Opportunity",
        description: "Salesforce Opportunity object",
        messageType: "Opportunity",
        dataFormatId: "sf-rest",
        content: `{
  "attributes": {
    "type": "Opportunity",
    "referenceId": "OppRef1"
  },
  "Name": "Acme - Enterprise License 2025",
  "AccountId": "001xx000003DGbYAAW",
  "StageName": "Proposal/Price Quote",
  "Amount": 150000.00,
  "CloseDate": "2025-06-30",
  "Probability": 60,
  "Type": "New Customer",
  "LeadSource": "Web",
  "Description": "Enterprise license renewal with expanded seats",
  "NextStep": "Schedule executive review meeting"
}`,
      },
      {
        id: "sf-contact",
        name: "Contact",
        description: "Salesforce Contact object",
        messageType: "Contact",
        dataFormatId: "sf-rest",
        content: `{
  "attributes": {
    "type": "Contact",
    "referenceId": "ContactRef1"
  },
  "FirstName": "Jane",
  "LastName": "Smith",
  "Email": "jane.smith@acme.example.com",
  "Phone": "+1-415-555-0200",
  "Title": "VP of Engineering",
  "Department": "Engineering",
  "AccountId": "001xx000003DGbYAAW",
  "MailingStreet": "123 Main Street",
  "MailingCity": "San Francisco",
  "MailingState": "CA",
  "MailingPostalCode": "94105"
}`,
      },
    ],
  },
  {
    id: "oracle-ebs",
    name: "Oracle EBS",
    category: "ERP",
    icon: "OE",
    color: "bg-red-600",
    description: "Oracle E-Business Suite with XML Gateway",
    payloadFormat: "xml",
    dataFormats: [
      { id: "oracle-xml-gw", name: "XML Gateway", description: "Oracle XML Gateway messages", protocol: "HTTP/SOAP" },
      { id: "oracle-oic", name: "OIC/SOA", description: "Oracle Integration Cloud / SOA Composite", protocol: "REST/SOAP" },
      { id: "oracle-rest", name: "REST API", description: "Oracle REST Data Services (ORDS)", protocol: "REST/HTTPS" },
      { id: "oracle-fbdi", name: "FBDI", description: "File-Based Data Import", protocol: "CSV/REST" },
      { id: "oracle-bip", name: "BI Publisher", description: "Oracle BI Publisher report output", protocol: "SOAP/HTTPS" },
    ],
    samplePayloads: [
      {
        id: "oracle-po",
        name: "Purchase Order",
        description: "Oracle EBS Purchase Order XML",
        messageType: "PROCESS_PO",
        dataFormatId: "oracle-xml-gw",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<PROCESS_PO_007>
  <HEADER_ID>10001</HEADER_ID>
  <PO_NUMBER>PO-2025-001</PO_NUMBER>
  <VENDOR_NAME>Global Supplies Inc.</VENDOR_NAME>
  <VENDOR_SITE_CODE>MAIN</VENDOR_SITE_CODE>
  <CURRENCY_CODE>USD</CURRENCY_CODE>
  <CREATION_DATE>2025-01-15</CREATION_DATE>
  <BUYER>JDOE</BUYER>
  <LINES>
    <LINE>
      <LINE_NUM>1</LINE_NUM>
      <ITEM_NUMBER>ITEM-001</ITEM_NUMBER>
      <ITEM_DESCRIPTION>Widget Type A</ITEM_DESCRIPTION>
      <QUANTITY>500</QUANTITY>
      <UNIT_PRICE>12.50</UNIT_PRICE>
      <UOM>EA</UOM>
      <NEED_BY_DATE>2025-02-15</NEED_BY_DATE>
    </LINE>
    <LINE>
      <LINE_NUM>2</LINE_NUM>
      <ITEM_NUMBER>ITEM-002</ITEM_NUMBER>
      <ITEM_DESCRIPTION>Widget Type B</ITEM_DESCRIPTION>
      <QUANTITY>200</QUANTITY>
      <UNIT_PRICE>25.00</UNIT_PRICE>
      <UOM>EA</UOM>
      <NEED_BY_DATE>2025-02-20</NEED_BY_DATE>
    </LINE>
  </LINES>
</PROCESS_PO_007>`,
      },
      {
        id: "oracle-invoice",
        name: "AP Invoice",
        description: "Oracle EBS Accounts Payable Invoice",
        messageType: "AP_INVOICE",
        dataFormatId: "oracle-xml-gw",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<AP_INVOICE_INTERFACE>
  <INVOICE_NUM>INV-2025-0042</INVOICE_NUM>
  <VENDOR_NAME>Global Supplies Inc.</VENDOR_NAME>
  <INVOICE_DATE>2025-01-20</INVOICE_DATE>
  <INVOICE_AMOUNT>11250.00</INVOICE_AMOUNT>
  <INVOICE_CURRENCY_CODE>USD</INVOICE_CURRENCY_CODE>
  <PAYMENT_METHOD>CHECK</PAYMENT_METHOD>
  <TERMS_NAME>Net 30</TERMS_NAME>
  <LINES>
    <LINE>
      <LINE_NUMBER>1</LINE_NUMBER>
      <AMOUNT>6250.00</AMOUNT>
      <DESCRIPTION>Widget Type A - 500 units</DESCRIPTION>
      <DIST_CODE>01-110-5100</DIST_CODE>
    </LINE>
    <LINE>
      <LINE_NUMBER>2</LINE_NUMBER>
      <AMOUNT>5000.00</AMOUNT>
      <DESCRIPTION>Widget Type B - 200 units</DESCRIPTION>
      <DIST_CODE>01-110-5200</DIST_CODE>
    </LINE>
  </LINES>
</AP_INVOICE_INTERFACE>`,
      },
    ],
  },
  {
    id: "workday",
    name: "Workday",
    category: "HCM",
    icon: "WD",
    color: "bg-orange-500",
    description: "Workday HCM and Finance platform",
    payloadFormat: "xml",
    dataFormats: [
      { id: "wd-soap", name: "SOAP/WWS", description: "Workday Web Services (SOAP)", protocol: "SOAP/HTTPS" },
      { id: "wd-rest", name: "REST API", description: "Workday REST API", protocol: "REST/HTTPS" },
      { id: "wd-raas", name: "RaaS", description: "Report as a Service (JSON/CSV/XML)", protocol: "REST/HTTPS" },
      { id: "wd-eis", name: "EIB", description: "Enterprise Interface Builder (file-based)", protocol: "CSV/SFTP" },
      { id: "wd-studio", name: "Studio", description: "Workday Studio integrations", protocol: "SOAP/HTTPS" },
    ],
    samplePayloads: [
      {
        id: "wd-worker",
        name: "Worker",
        description: "Workday Worker SOAP request",
        messageType: "Get_Workers",
        dataFormatId: "wd-soap",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<env:Envelope xmlns:env="http://schemas.xmlsoap.org/soap/envelope/">
  <env:Body>
    <wd:Get_Workers_Request xmlns:wd="urn:com.workday/bsvc" wd:version="v40.0">
      <wd:Request_References>
        <wd:Worker_Reference>
          <wd:ID wd:type="Employee_ID">EMP-001</wd:ID>
        </wd:Worker_Reference>
      </wd:Request_References>
      <wd:Response_Filter>
        <wd:Page>1</wd:Page>
        <wd:Count>100</wd:Count>
      </wd:Response_Filter>
      <wd:Response_Group>
        <wd:Include_Personal_Information>true</wd:Include_Personal_Information>
        <wd:Include_Employment_Information>true</wd:Include_Employment_Information>
        <wd:Include_Compensation>true</wd:Include_Compensation>
      </wd:Response_Group>
    </wd:Get_Workers_Request>
  </env:Body>
</env:Envelope>`,
      },
      {
        id: "wd-hire",
        name: "Hire Employee",
        description: "Workday Hire Employee event",
        messageType: "Hire_Employee",
        dataFormatId: "wd-soap",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<env:Envelope xmlns:env="http://schemas.xmlsoap.org/soap/envelope/">
  <env:Body>
    <wd:Hire_Employee_Request xmlns:wd="urn:com.workday/bsvc" wd:version="v40.0">
      <wd:Business_Process_Parameters>
        <wd:Auto_Complete>true</wd:Auto_Complete>
      </wd:Business_Process_Parameters>
      <wd:Hire_Employee_Data>
        <wd:Applicant_Data>
          <wd:Personal_Data>
            <wd:Name_Data>
              <wd:Legal_Name_Data>
                <wd:Name_Detail_Data>
                  <wd:First_Name>John</wd:First_Name>
                  <wd:Last_Name>Doe</wd:Last_Name>
                </wd:Name_Detail_Data>
              </wd:Legal_Name_Data>
            </wd:Name_Data>
            <wd:Contact_Data>
              <wd:Email_Address_Data>
                <wd:Email_Address>john.doe@company.com</wd:Email_Address>
                <wd:Usage_Data wd:Public="true">
                  <wd:Type_Data wd:Primary="true">
                    <wd:Type_Reference>
                      <wd:ID wd:type="Communication_Usage_Type_ID">WORK</wd:ID>
                    </wd:Type_Reference>
                  </wd:Type_Data>
                </wd:Usage_Data>
              </wd:Email_Address_Data>
            </wd:Contact_Data>
          </wd:Personal_Data>
        </wd:Applicant_Data>
        <wd:Organization_Reference>
          <wd:ID wd:type="Organization_Reference_ID">ORG-ENG-001</wd:ID>
        </wd:Organization_Reference>
        <wd:Position_Reference>
          <wd:ID wd:type="Position_ID">POS-DEV-042</wd:ID>
        </wd:Position_Reference>
        <wd:Hire_Date>2025-02-01</wd:Hire_Date>
      </wd:Hire_Employee_Data>
    </wd:Hire_Employee_Request>
  </env:Body>
</env:Envelope>`,
      },
    ],
  },
  {
    id: "servicenow",
    name: "ServiceNow",
    category: "ITSM",
    icon: "SN",
    color: "bg-green-600",
    description: "ServiceNow IT Service Management platform",
    payloadFormat: "json",
    dataFormats: [
      { id: "sn-table", name: "Table API", description: "ServiceNow Table API (REST)", protocol: "REST/HTTPS" },
      { id: "sn-scripted", name: "Scripted REST", description: "Custom Scripted REST APIs", protocol: "REST/HTTPS" },
      { id: "sn-import", name: "Import Set", description: "Import Set / Transform Map API", protocol: "REST/HTTPS" },
      { id: "sn-soap", name: "SOAP/WSDL", description: "ServiceNow Direct SOAP web services", protocol: "SOAP/HTTPS" },
      { id: "sn-flow", name: "Flow Designer", description: "Integration Hub / Flow Designer actions", protocol: "REST/HTTPS" },
    ],
    samplePayloads: [
      {
        id: "sn-incident",
        name: "Incident",
        description: "ServiceNow Incident record",
        messageType: "incident",
        dataFormatId: "sn-table",
        content: `{
  "short_description": "Unable to access email application",
  "description": "User reports email client shows connection error since 9:00 AM. Multiple users in Building A affected. VPN connected, other apps working fine.",
  "caller_id": "USR-00142",
  "category": "Network",
  "subcategory": "Email",
  "impact": "2",
  "urgency": "2",
  "priority": "3",
  "assignment_group": "IT Support - Tier 1",
  "assigned_to": "",
  "state": "1",
  "contact_type": "Phone",
  "cmdb_ci": "Email Server - EXCH01",
  "location": "Building A - Floor 3",
  "opened_at": "2025-01-15T09:15:00Z"
}`,
      },
      {
        id: "sn-change",
        dataFormatId: "sn-table",
        name: "Change Request",
        description: "ServiceNow Change Request record",
        messageType: "change_request",
        content: `{
  "short_description": "Upgrade database server to PostgreSQL 16",
  "description": "Upgrade the production database from PostgreSQL 14 to PostgreSQL 16 to leverage performance improvements and new features.",
  "type": "Normal",
  "category": "Hardware",
  "priority": "3",
  "risk": "Moderate",
  "impact": "2",
  "state": "New",
  "assignment_group": "Database Administration",
  "assigned_to": "DBA-TEAM-LEAD",
  "start_date": "2025-02-01T02:00:00Z",
  "end_date": "2025-02-01T06:00:00Z",
  "implementation_plan": "1. Take backup\\n2. Stop application servers\\n3. Upgrade PostgreSQL\\n4. Run validation scripts\\n5. Start application servers",
  "backout_plan": "Restore from backup, revert to PostgreSQL 14",
  "test_plan": "Execute standard regression test suite"
}`,
      },
    ],
  },
  {
    id: "rest-api",
    name: "REST API",
    category: "Integration",
    icon: "R",
    color: "bg-violet-600",
    description: "Generic REST API endpoint",
    payloadFormat: "json",
    dataFormats: [
      { id: "rest-json", name: "JSON", description: "Standard JSON REST payload", protocol: "REST/HTTPS" },
      { id: "rest-graphql", name: "GraphQL", description: "GraphQL query/mutation", protocol: "GraphQL/HTTPS" },
      { id: "rest-xml", name: "XML/REST", description: "XML over REST endpoint", protocol: "REST/HTTPS" },
      { id: "rest-form", name: "Form Data", description: "URL-encoded or multipart form data", protocol: "REST/HTTPS" },
      { id: "rest-jsonapi", name: "JSON:API", description: "JSON:API specification format", protocol: "REST/HTTPS" },
    ],
    samplePayloads: [
      {
        id: "rest-order",
        name: "Create Order",
        description: "REST API order creation payload",
        messageType: "POST /api/orders",
        dataFormatId: "rest-json",
        content: `{
  "orderId": "ORD-2025-00142",
  "customerId": "CUST-001",
  "orderDate": "2025-01-15T10:30:00Z",
  "status": "pending",
  "currency": "USD",
  "items": [
    {
      "lineNumber": 1,
      "productId": "PROD-A100",
      "productName": "Enterprise Widget",
      "quantity": 10,
      "unitPrice": 49.99,
      "totalPrice": 499.90
    },
    {
      "lineNumber": 2,
      "productId": "PROD-B200",
      "productName": "Premium Gadget",
      "quantity": 5,
      "unitPrice": 129.99,
      "totalPrice": 649.95
    }
  ],
  "shippingAddress": {
    "street": "456 Oak Avenue",
    "city": "Austin",
    "state": "TX",
    "postalCode": "78701",
    "country": "US"
  },
  "totalAmount": 1149.85
}`,
      },
      {
        id: "rest-customer",
        dataFormatId: "rest-json",
        name: "Customer Profile",
        description: "REST API customer profile payload",
        messageType: "POST /api/customers",
        content: `{
  "customerId": "CUST-001",
  "firstName": "Robert",
  "lastName": "Johnson",
  "email": "robert.johnson@example.com",
  "phone": "+1-512-555-0300",
  "company": "Johnson Industries",
  "tier": "Gold",
  "addresses": [
    {
      "type": "billing",
      "street": "789 Elm Drive",
      "city": "Austin",
      "state": "TX",
      "postalCode": "78702",
      "country": "US"
    }
  ],
  "preferences": {
    "language": "en",
    "currency": "USD",
    "notifications": true
  }
}`,
      },
    ],
  },
  {
    id: "soap-service",
    name: "SOAP Service",
    category: "Integration",
    icon: "WS",
    color: "bg-amber-600",
    description: "Generic SOAP Web Service",
    payloadFormat: "xml",
    dataFormats: [
      { id: "soap-11", name: "SOAP 1.1", description: "SOAP 1.1 envelope", protocol: "SOAP/HTTP" },
      { id: "soap-12", name: "SOAP 1.2", description: "SOAP 1.2 envelope", protocol: "SOAP/HTTP" },
      { id: "soap-mtom", name: "MTOM", description: "SOAP with MTOM binary attachments", protocol: "SOAP/HTTP" },
      { id: "soap-wsse", name: "WS-Security", description: "SOAP with WS-Security headers", protocol: "SOAP/HTTPS" },
    ],
    samplePayloads: [
      {
        id: "soap-order",
        name: "Submit Order",
        description: "SOAP order submission request",
        messageType: "SubmitOrder",
        dataFormatId: "soap-11",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ord="http://example.com/orders">
  <soap:Header>
    <ord:AuthToken>
      <ord:Token>eyJhbGciOiJIUzI1NiJ9.sample</ord:Token>
    </ord:AuthToken>
  </soap:Header>
  <soap:Body>
    <ord:SubmitOrderRequest>
      <ord:OrderHeader>
        <ord:OrderNumber>SO-2025-00142</ord:OrderNumber>
        <ord:OrderDate>2025-01-15</ord:OrderDate>
        <ord:CustomerNumber>CUST-001</ord:CustomerNumber>
        <ord:Currency>USD</ord:Currency>
      </ord:OrderHeader>
      <ord:OrderLines>
        <ord:Line>
          <ord:LineNumber>1</ord:LineNumber>
          <ord:ItemNumber>ITEM-A100</ord:ItemNumber>
          <ord:Description>Enterprise Widget</ord:Description>
          <ord:Quantity>10</ord:Quantity>
          <ord:UnitPrice>49.99</ord:UnitPrice>
        </ord:Line>
      </ord:OrderLines>
    </ord:SubmitOrderRequest>
  </soap:Body>
</soap:Envelope>`,
      },
      {
        id: "soap-status",
        dataFormatId: "soap-11",
        name: "Order Status Response",
        description: "SOAP order status inquiry response",
        messageType: "GetOrderStatus",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ord="http://example.com/orders">
  <soap:Body>
    <ord:GetOrderStatusResponse>
      <ord:OrderNumber>SO-2025-00142</ord:OrderNumber>
      <ord:Status>Processing</ord:Status>
      <ord:StatusDate>2025-01-15T14:30:00Z</ord:StatusDate>
      <ord:EstimatedDelivery>2025-01-22</ord:EstimatedDelivery>
      <ord:TrackingEvents>
        <ord:Event>
          <ord:Timestamp>2025-01-15T10:30:00Z</ord:Timestamp>
          <ord:Description>Order received</ord:Description>
        </ord:Event>
        <ord:Event>
          <ord:Timestamp>2025-01-15T14:30:00Z</ord:Timestamp>
          <ord:Description>Payment confirmed</ord:Description>
        </ord:Event>
      </ord:TrackingEvents>
    </ord:GetOrderStatusResponse>
  </soap:Body>
</soap:Envelope>`,
      },
    ],
  },
  {
    id: "kafka",
    name: "Apache Kafka",
    category: "Messaging",
    icon: "K",
    color: "bg-neutral-700 dark:bg-neutral-500",
    description: "Apache Kafka event streaming platform",
    payloadFormat: "json",
    dataFormats: [
      { id: "kafka-json", name: "JSON", description: "Standard JSON event payload", protocol: "Kafka/TCP" },
      { id: "kafka-avro", name: "Avro", description: "Apache Avro serialized with Schema Registry", protocol: "Kafka/TCP" },
      { id: "kafka-protobuf", name: "Protobuf", description: "Protocol Buffers serialized events", protocol: "Kafka/TCP" },
      { id: "kafka-cloudevents", name: "CloudEvents", description: "CNCF CloudEvents specification", protocol: "Kafka/TCP" },
    ],
    samplePayloads: [
      {
        id: "kafka-order-event",
        name: "Order Created Event",
        description: "Kafka event for order creation",
        messageType: "order.created",
        dataFormatId: "kafka-json",
        content: `{
  "eventId": "evt-a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "eventType": "order.created",
  "eventTimestamp": "2025-01-15T10:30:00.000Z",
  "source": "order-service",
  "correlationId": "corr-xyz-001",
  "data": {
    "orderId": "ORD-2025-00142",
    "customerId": "CUST-001",
    "totalAmount": 1149.85,
    "currency": "USD",
    "itemCount": 2,
    "status": "created"
  },
  "metadata": {
    "version": "1.0",
    "partition": 3,
    "offset": 15042
  }
}`,
      },
      {
        id: "kafka-user-event",
        dataFormatId: "kafka-json",
        name: "User Updated Event",
        description: "Kafka event for user profile update",
        messageType: "user.updated",
        content: `{
  "eventId": "evt-f7g8h9i0-j1k2-3456-lmno-pq7890123456",
  "eventType": "user.updated",
  "eventTimestamp": "2025-01-15T11:00:00.000Z",
  "source": "user-service",
  "correlationId": "corr-abc-002",
  "data": {
    "userId": "USR-00142",
    "changes": ["email", "phone"],
    "previousValues": {
      "email": "old.email@example.com",
      "phone": "+1-555-0100"
    },
    "newValues": {
      "email": "new.email@example.com",
      "phone": "+1-555-0200"
    }
  },
  "metadata": {
    "version": "1.0",
    "partition": 1,
    "offset": 8901
  }
}`,
      },
    ],
  },
  {
    id: "aws-sqs",
    name: "AWS SQS/SNS",
    category: "Cloud",
    icon: "AWS",
    color: "bg-yellow-600",
    description: "Amazon Web Services messaging (SQS/SNS)",
    payloadFormat: "json",
    dataFormats: [
      { id: "aws-sqs-std", name: "SQS Standard", description: "Standard SQS queue message", protocol: "HTTPS/API" },
      { id: "aws-sqs-fifo", name: "SQS FIFO", description: "FIFO queue with deduplication", protocol: "HTTPS/API" },
      { id: "aws-sns", name: "SNS Notification", description: "SNS topic notification", protocol: "HTTPS/API" },
      { id: "aws-eventbridge", name: "EventBridge", description: "Amazon EventBridge event", protocol: "HTTPS/API" },
      { id: "aws-lambda", name: "Lambda Event", description: "AWS Lambda invocation event", protocol: "HTTPS/API" },
    ],
    samplePayloads: [
      {
        id: "aws-sqs-msg",
        name: "SQS Message",
        description: "AWS SQS queue message",
        messageType: "SQS",
        dataFormatId: "aws-sqs-std",
        content: `{
  "MessageId": "msg-a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "ReceiptHandle": "AQEBwJnKyrHigUMZj6rYigCg...",
  "Body": {
    "type": "ORDER_NOTIFICATION",
    "orderId": "ORD-2025-00142",
    "action": "PROCESS",
    "priority": "NORMAL",
    "payload": {
      "customerName": "Acme Corp",
      "orderTotal": 1149.85,
      "itemCount": 2
    }
  },
  "Attributes": {
    "ApproximateReceiveCount": "1",
    "SentTimestamp": "1705312200000",
    "SenderId": "AIDAEXAMPLE",
    "ApproximateFirstReceiveTimestamp": "1705312201000"
  },
  "MessageAttributes": {
    "Source": {
      "DataType": "String",
      "StringValue": "order-service"
    }
  }
}`,
      },
    ],
  },
  {
    id: "database",
    name: "Database",
    category: "Data Store",
    icon: "DB",
    color: "bg-emerald-600",
    description: "Relational database (SQL-based payload)",
    payloadFormat: "json",
    dataFormats: [
      { id: "db-jdbc", name: "JDBC/SQL", description: "JDBC SQL query/DML payload", protocol: "JDBC/TCP" },
      { id: "db-stored-proc", name: "Stored Procedure", description: "Stored procedure call payload", protocol: "JDBC/TCP" },
      { id: "db-cdc", name: "CDC", description: "Change Data Capture event", protocol: "CDC/TCP" },
      { id: "db-json", name: "JSON Document", description: "Document store JSON payload", protocol: "REST/HTTPS" },
      { id: "db-bulk", name: "Bulk Load", description: "Bulk data load (CSV/flat file)", protocol: "JDBC/FILE" },
    ],
    samplePayloads: [
      {
        id: "db-insert",
        name: "Insert Record",
        description: "Database insert operation payload",
        messageType: "INSERT",
        dataFormatId: "db-jdbc",
        content: `{
  "operation": "INSERT",
  "table": "orders",
  "data": {
    "order_id": "ORD-2025-00142",
    "customer_id": "CUST-001",
    "order_date": "2025-01-15T10:30:00Z",
    "status": "pending",
    "total_amount": 1149.85,
    "currency": "USD",
    "shipping_address": "456 Oak Avenue, Austin, TX 78701",
    "created_at": "2025-01-15T10:30:00Z",
    "updated_at": "2025-01-15T10:30:00Z"
  }
}`,
      },
      {
        id: "db-batch",
        dataFormatId: "db-jdbc",
        name: "Batch Upsert",
        description: "Database batch upsert operation",
        messageType: "BATCH_UPSERT",
        content: `{
  "operation": "BATCH_UPSERT",
  "table": "products",
  "conflictKey": "product_id",
  "records": [
    {
      "product_id": "PROD-A100",
      "name": "Enterprise Widget",
      "category": "Hardware",
      "price": 49.99,
      "stock_quantity": 1500,
      "active": true
    },
    {
      "product_id": "PROD-B200",
      "name": "Premium Gadget",
      "category": "Electronics",
      "price": 129.99,
      "stock_quantity": 800,
      "active": true
    }
  ]
}`,
      },
    ],
  },
];

export interface MiddlewareDefinition {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
}

export interface IntegrationInterface {
  id: string;
  name: string;
  description: string;
  sourceSystemId: string;
  targetSystemId: string;
  sourceFormat: string;
  targetFormat: string;
  direction: "outbound" | "inbound" | "bidirectional";
  messageType: string;
  protocol: string;
}

export interface FieldMapping {
  sourceField: string;
  targetField: string;
  transformation: string;
  status: "mapped" | "default" | "unmapped";
}

export interface InterfaceValidation {
  status: "pass" | "warn" | "fail";
  label: string;
  detail: string;
}

export const middlewares: MiddlewareDefinition[] = [
  { id: "mulesoft", name: "MuleSoft", icon: "MS", color: "bg-blue-500", description: "MuleSoft Anypoint Platform" },
  { id: "dell-boomi", name: "Dell Boomi", icon: "DB", color: "bg-indigo-500", description: "Dell Boomi AtomSphere" },
  { id: "sap-cpi", name: "SAP CPI", icon: "CPI", color: "bg-blue-700", description: "SAP Cloud Platform Integration" },
  { id: "ibm-iib", name: "IBM ACE", icon: "ACE", color: "bg-slate-700", description: "IBM App Connect Enterprise" },
  { id: "azure-is", name: "Azure Integration", icon: "AZ", color: "bg-cyan-600", description: "Azure Integration Services" },
  { id: "ws02", name: "WSO2", icon: "W2", color: "bg-orange-600", description: "WSO2 Enterprise Integrator" },
];

export function getMiddlewareById(id: string): MiddlewareDefinition | undefined {
  return middlewares.find((m) => m.id === id);
}

export const integrationInterfaces: IntegrationInterface[] = [
  { id: "sap-sf-account", name: "SAP Customer → SF Account", description: "Customer master sync from SAP to Salesforce", sourceSystemId: "sap-erp", targetSystemId: "salesforce", sourceFormat: "IDoc (DEBMAS)", targetFormat: "REST API (Account)", direction: "outbound", messageType: "DEBMAS07", protocol: "IDoc → REST" },
  { id: "sap-sf-order", name: "SF Order → SAP Sales Order", description: "Sales order replication from Salesforce to SAP", sourceSystemId: "salesforce", targetSystemId: "sap-erp", sourceFormat: "REST API (Order)", targetFormat: "IDoc (ORDERS01)", direction: "outbound", messageType: "ORDERS01", protocol: "REST → IDoc" },
  { id: "sap-sf-product", name: "SAP Material → SF Product", description: "Material/product master sync to Salesforce", sourceSystemId: "sap-erp", targetSystemId: "salesforce", sourceFormat: "IDoc (MATMAS)", targetFormat: "REST API (Product2)", direction: "outbound", messageType: "MATMAS05", protocol: "IDoc → REST" },
  { id: "sap-sf-invoice", name: "SAP Invoice → SF Opportunity", description: "Invoice to opportunity amount update", sourceSystemId: "sap-erp", targetSystemId: "salesforce", sourceFormat: "IDoc (INVOIC)", targetFormat: "REST API (Opportunity)", direction: "outbound", messageType: "INVOIC02", protocol: "IDoc → REST" },

  { id: "sap-oracle-po", name: "SAP PO → Oracle PO", description: "Purchase order sync between ERP systems", sourceSystemId: "sap-erp", targetSystemId: "oracle-ebs", sourceFormat: "IDoc (ORDERS)", targetFormat: "XML Gateway (PO)", direction: "outbound", messageType: "ORDERS01", protocol: "IDoc → XML GW" },
  { id: "oracle-sap-invoice", name: "Oracle Invoice → SAP Invoice", description: "AP Invoice sync from Oracle to SAP", sourceSystemId: "oracle-ebs", targetSystemId: "sap-erp", sourceFormat: "XML Gateway (Invoice)", targetFormat: "IDoc (INVOIC)", direction: "outbound", messageType: "AP_INVOICE", protocol: "XML GW → IDoc" },

  { id: "sap-wd-employee", name: "SAP HR → Workday Worker", description: "Employee master data sync to Workday", sourceSystemId: "sap-erp", targetSystemId: "workday", sourceFormat: "IDoc (HRMD)", targetFormat: "SOAP/WWS (Worker)", direction: "outbound", messageType: "HRMD_A07", protocol: "IDoc → SOAP" },
  { id: "wd-sap-hire", name: "Workday Hire → SAP HR", description: "New hire replication to SAP HR", sourceSystemId: "workday", targetSystemId: "sap-erp", sourceFormat: "SOAP/WWS (Hire)", targetFormat: "IDoc (HRMD)", direction: "outbound", messageType: "Hire_Employee", protocol: "SOAP → IDoc" },

  { id: "sf-sn-incident", name: "SF Case → SN Incident", description: "Case to incident sync for support escalation", sourceSystemId: "salesforce", targetSystemId: "servicenow", sourceFormat: "REST API (Case)", targetFormat: "Table API (Incident)", direction: "outbound", messageType: "Case", protocol: "REST → REST" },
  { id: "sn-sf-case", name: "SN Incident → SF Case", description: "Incident status sync back to Salesforce", sourceSystemId: "servicenow", targetSystemId: "salesforce", sourceFormat: "Table API (Incident)", targetFormat: "REST API (Case)", direction: "outbound", messageType: "incident", protocol: "REST → REST" },

  { id: "sap-kafka-order", name: "SAP Order → Kafka Event", description: "Sales order event publishing to Kafka", sourceSystemId: "sap-erp", targetSystemId: "kafka", sourceFormat: "IDoc (ORDERS)", targetFormat: "JSON (Event)", direction: "outbound", messageType: "order.created", protocol: "IDoc → Kafka" },
  { id: "kafka-sf-event", name: "Kafka Event → SF Platform Event", description: "Event forwarding from Kafka to Salesforce", sourceSystemId: "kafka", targetSystemId: "salesforce", sourceFormat: "JSON (Event)", targetFormat: "Streaming/CDC (Event)", direction: "outbound", messageType: "order.created", protocol: "Kafka → REST" },

  { id: "sf-rest-api", name: "SF → REST API Sync", description: "Salesforce data sync to custom REST API", sourceSystemId: "salesforce", targetSystemId: "rest-api", sourceFormat: "REST API (sObject)", targetFormat: "JSON (REST)", direction: "outbound", messageType: "Account", protocol: "REST → REST" },
  { id: "rest-sf-upsert", name: "REST API → SF Upsert", description: "External data upsert into Salesforce", sourceSystemId: "rest-api", targetSystemId: "salesforce", sourceFormat: "JSON (REST)", targetFormat: "REST API (sObject)", direction: "outbound", messageType: "POST /api/sync", protocol: "REST → REST" },

  { id: "sap-db-replicate", name: "SAP → Database Replicate", description: "SAP data replication to staging database", sourceSystemId: "sap-erp", targetSystemId: "database", sourceFormat: "OData (Entity)", targetFormat: "JDBC/SQL (INSERT)", direction: "outbound", messageType: "DB_REPLICATE", protocol: "OData → JDBC" },
  { id: "db-sap-load", name: "Database → SAP Data Load", description: "Bulk data load from database to SAP", sourceSystemId: "database", targetSystemId: "sap-erp", sourceFormat: "JDBC/SQL (SELECT)", targetFormat: "IDoc (Batch)", direction: "outbound", messageType: "BATCH_LOAD", protocol: "JDBC → IDoc" },

  { id: "oracle-sf-account", name: "Oracle Customer → SF Account", description: "Customer sync from Oracle EBS to Salesforce", sourceSystemId: "oracle-ebs", targetSystemId: "salesforce", sourceFormat: "XML Gateway (Customer)", targetFormat: "REST API (Account)", direction: "outbound", messageType: "AR_CUSTOMER", protocol: "XML GW → REST" },
  { id: "wd-sn-worker", name: "Workday → ServiceNow User", description: "Worker/user provisioning to ServiceNow", sourceSystemId: "workday", targetSystemId: "servicenow", sourceFormat: "SOAP/WWS (Worker)", targetFormat: "Table API (sys_user)", direction: "outbound", messageType: "Get_Workers", protocol: "SOAP → REST" },

  { id: "sap-sqs-notify", name: "SAP → AWS SQS Notification", description: "SAP event notifications to AWS SQS", sourceSystemId: "sap-erp", targetSystemId: "aws-sqs", sourceFormat: "IDoc (Event)", targetFormat: "SQS Standard (Message)", direction: "outbound", messageType: "EVENT_NOTIFY", protocol: "IDoc → SQS" },
  { id: "sqs-sap-process", name: "AWS SQS → SAP Processing", description: "Queue message processing in SAP", sourceSystemId: "aws-sqs", targetSystemId: "sap-erp", sourceFormat: "SQS Standard (Message)", targetFormat: "IDoc (PROCESS)", direction: "outbound", messageType: "SQS_PROCESS", protocol: "SQS → IDoc" },

  { id: "sap-soap-ws", name: "SAP → SOAP Service", description: "SAP calling external SOAP web service", sourceSystemId: "sap-erp", targetSystemId: "soap-service", sourceFormat: "Proxy/ABAP (Request)", targetFormat: "SOAP 1.1 (Envelope)", direction: "outbound", messageType: "WS_CALL", protocol: "ABAP Proxy → SOAP" },
  { id: "soap-sap-response", name: "SOAP Response → SAP", description: "SOAP service response processing in SAP", sourceSystemId: "soap-service", targetSystemId: "sap-erp", sourceFormat: "SOAP 1.1 (Response)", targetFormat: "Proxy/ABAP (Response)", direction: "outbound", messageType: "WS_RESPONSE", protocol: "SOAP → ABAP Proxy" },
];

export function getInterfacesForSystems(sourceId: string, targetId: string): IntegrationInterface[] {
  return integrationInterfaces.filter(
    (iface) => iface.sourceSystemId === sourceId && iface.targetSystemId === targetId
  );
}

export function generateFieldMappings(
  sourcePayload: string,
  sourceSystem: SystemDefinition,
  targetSystem: SystemDefinition
): FieldMapping[] {
  const sourceFields = extractFields(sourcePayload, sourceSystem.payloadFormat);
  const targetFields = guessTargetFields(sourceFields, sourceSystem, targetSystem);
  return targetFields;
}

function extractFields(payload: string, format: string): string[] {
  if (format === "xml") {
    return extractXmlFields(payload);
  }
  if (format === "json") {
    return extractJsonFields(payload);
  }
  return [];
}

function extractXmlFields(xml: string): string[] {
  const fields: string[] = [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "text/xml");
  function walk(el: Element, path: string) {
    const name = el.localName;
    const currentPath = path ? `${path}/${name}` : name;
    const children = Array.from(el.children);
    if (children.length === 0) {
      fields.push(currentPath);
    } else {
      const seen = new Set<string>();
      for (const child of children) {
        const childName = child.localName;
        if (!seen.has(childName)) {
          seen.add(childName);
          walk(child, currentPath);
        }
      }
    }
  }
  if (doc.documentElement) walk(doc.documentElement, "");
  return fields;
}

function extractJsonFields(json: string): string[] {
  try {
    const data = JSON.parse(json);
    const fields: string[] = [];
    function walk(obj: any, path: string) {
      if (typeof obj !== "object" || obj === null) {
        fields.push(path);
        return;
      }
      if (Array.isArray(obj)) {
        if (obj.length > 0 && typeof obj[0] === "object") {
          walk(obj[0], path + "[]");
        } else {
          fields.push(path + "[]");
        }
        return;
      }
      for (const [key, value] of Object.entries(obj)) {
        walk(value, path ? `${path}.${key}` : key);
      }
    }
    walk(data, "");
    return fields;
  } catch {
    return [];
  }
}

const fieldNameMap: Record<string, string[]> = {
  order: ["orderId", "OrderNumber", "PO_NUMBER", "order_id", "SO_NUMBER", "BSART"],
  customer: ["customerId", "CustomerNumber", "VENDOR_NAME", "AccountId", "caller_id", "customer_id"],
  amount: ["Amount", "totalAmount", "INVOICE_AMOUNT", "NETWR", "total_amount", "orderTotal", "AnnualRevenue"],
  date: ["orderDate", "OrderDate", "CREATION_DATE", "CloseDate", "opened_at", "order_date", "INVOICE_DATE"],
  name: ["Name", "customerName", "VENDOR_NAME", "FirstName", "LastName", "MAKTX", "short_description", "name"],
  status: ["status", "Status", "StageName", "state"],
  quantity: ["quantity", "Quantity", "MENGE", "QUANTITY", "stock_quantity"],
  price: ["unitPrice", "UnitPrice", "UNIT_PRICE", "VPREI", "price"],
  currency: ["currency", "Currency", "CURCY", "CURRENCY_CODE", "INVOICE_CURRENCY_CODE"],
  description: ["description", "Description", "ITEM_DESCRIPTION", "DESCRIPTION", "MAKTX"],
  email: ["email", "Email", "Email_Address"],
  phone: ["phone", "Phone"],
  address: ["shippingAddress", "BillingStreet", "MailingStreet", "street", "shipping_address"],
  item: ["productId", "ItemNumber", "ITEM_NUMBER", "MATNR", "IDTNR", "product_id"],
};

function guessTargetFields(
  sourceFields: string[],
  source: SystemDefinition,
  target: SystemDefinition
): FieldMapping[] {
  const mappings: FieldMapping[] = [];
  for (const sf of sourceFields) {
    const leafName = sf.split(/[./\[\]]/).filter(Boolean).pop() || sf;
    let matchedCategory = "";
    for (const [category, names] of Object.entries(fieldNameMap)) {
      if (names.some((n) => leafName.toLowerCase().includes(n.toLowerCase()) || n.toLowerCase().includes(leafName.toLowerCase()))) {
        matchedCategory = category;
        break;
      }
    }

    if (matchedCategory) {
      const targetCandidates = fieldNameMap[matchedCategory];
      const targetLeaf = targetCandidates.find((c) => c !== leafName) || targetCandidates[0];
      const targetPath = target.payloadFormat === "xml"
        ? `${target.id.replace(/-/g, "_")}/${targetLeaf}`
        : targetLeaf;
      mappings.push({
        sourceField: sf,
        targetField: targetPath,
        transformation: source.payloadFormat !== target.payloadFormat
          ? `${source.payloadFormat.toUpperCase()} → ${target.payloadFormat.toUpperCase()} conversion`
          : "Direct mapping",
        status: "mapped",
      });
    } else {
      const isCommonField = /^(type|id|version|xmlns|segment|tabnam|mandt|begin|msgfn|sndprt|rcvprt|sndprn|rcvprn|docnum|idoctyp|mestyp|referenceId)$/i.test(leafName);
      if (isCommonField) {
        mappings.push({
          sourceField: sf,
          targetField: "",
          transformation: "No target mapping found",
          status: "unmapped",
        });
      } else {
        const targetPath = target.payloadFormat === "xml"
          ? `${target.id.replace(/-/g, "_")}/${leafName}`
          : leafName;
        mappings.push({
          sourceField: sf,
          targetField: targetPath,
          transformation: "Default (pass-through)",
          status: "default",
        });
      }
    }
  }
  return mappings;
}

export function validateInterface(
  sourceSystem: SystemDefinition,
  targetSystem: SystemDefinition,
  mappings: FieldMapping[],
  middlewareName: string
): InterfaceValidation[] {
  const validations: InterfaceValidation[] = [];
  const mapped = mappings.filter((m) => m.status === "mapped").length;
  const defaulted = mappings.filter((m) => m.status === "default").length;
  const unmapped = mappings.filter((m) => m.status === "unmapped").length;
  const total = mappings.length;

  validations.push({
    status: "pass",
    label: "Connectivity",
    detail: `${middlewareName} adapter configured for ${sourceSystem.name} → ${targetSystem.name}`,
  });

  if (sourceSystem.payloadFormat !== targetSystem.payloadFormat) {
    validations.push({
      status: "pass",
      label: "Format Conversion",
      detail: `${sourceSystem.payloadFormat.toUpperCase()} → ${targetSystem.payloadFormat.toUpperCase()} transformer available`,
    });
  } else {
    validations.push({
      status: "pass",
      label: "Format Compatibility",
      detail: `Both systems use ${sourceSystem.payloadFormat.toUpperCase()} — no format conversion needed`,
    });
  }

  const mappingPct = total > 0 ? Math.round((mapped / total) * 100) : 0;
  validations.push({
    status: mappingPct >= 80 ? "pass" : mappingPct >= 50 ? "warn" : "fail",
    label: "Field Mapping Coverage",
    detail: `${mapped}/${total} fields mapped (${mappingPct}%), ${defaulted} default, ${unmapped} unmapped`,
  });

  const hasOrderFields = mappings.some((m) => m.sourceField.toLowerCase().includes("order") || m.sourceField.toLowerCase().includes("po_number"));
  const hasAmountFields = mappings.some((m) => m.sourceField.toLowerCase().includes("amount") || m.sourceField.toLowerCase().includes("price") || m.sourceField.toLowerCase().includes("netwr"));

  if (hasOrderFields) {
    validations.push({
      status: "pass",
      label: "Business Key Mapping",
      detail: "Order/document identifier fields are mapped between systems",
    });
  }

  if (hasAmountFields && sourceSystem.payloadFormat !== targetSystem.payloadFormat) {
    validations.push({
      status: "warn",
      label: "Numeric Precision",
      detail: "Monetary fields detected — verify decimal precision is preserved during format conversion",
    });
  }

  validations.push({
    status: "pass",
    label: "Error Handling",
    detail: `${middlewareName} retry policy: 3 attempts with exponential backoff`,
  });

  const hasDateFields = mappings.some((m) => {
    const leaf = m.sourceField.split(/[./]/).pop()?.toLowerCase() || "";
    return leaf.includes("date") || leaf.includes("timestamp") || leaf.includes("time");
  });
  if (hasDateFields) {
    validations.push({
      status: "warn",
      label: "Date Format",
      detail: "Date/time fields detected — ensure timezone handling is consistent between systems",
    });
  }

  validations.push({
    status: "pass",
    label: "Message Tracking",
    detail: `Correlation ID and audit logging enabled on ${middlewareName}`,
  });

  return validations;
}

export function getSystemById(id: string): SystemDefinition | undefined {
  return systems.find((s) => s.id === id);
}

export function getSystemCategories(): string[] {
  return [...new Set(systems.map((s) => s.category))];
}

export function transformPayload(
  sourcePayload: string,
  sourceSystem: SystemDefinition,
  targetSystem: SystemDefinition
): string {
  const sourceIsXml = sourceSystem.payloadFormat === "xml";
  const targetIsXml = targetSystem.payloadFormat === "xml";
  const sourceIsJson = sourceSystem.payloadFormat === "json";
  const targetIsJson = targetSystem.payloadFormat === "json";

  if (sourceIsXml && targetIsJson) {
    return xmlToSimpleJson(sourcePayload, targetSystem);
  }
  if (sourceIsJson && targetIsXml) {
    return jsonToSimpleXml(sourcePayload, targetSystem);
  }
  if (sourceIsJson && targetIsJson) {
    return reformatJson(sourcePayload, targetSystem);
  }
  if (sourceIsXml && targetIsXml) {
    return reformatXml(sourcePayload, targetSystem);
  }
  return sourcePayload;
}

function xmlToSimpleJson(xml: string, target: SystemDefinition): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "text/xml");

  function elementToObj(el: Element): any {
    const obj: any = {};
    for (const attr of Array.from(el.attributes)) {
      obj[`@${attr.name}`] = attr.value;
    }
    const children = Array.from(el.children);
    if (children.length === 0) {
      const text = el.textContent?.trim() || "";
      if (Object.keys(obj).length > 0) {
        obj["#text"] = text;
        return obj;
      }
      return text;
    }
    for (const child of children) {
      const key = child.localName;
      const val = elementToObj(child);
      if (obj[key] !== undefined) {
        if (!Array.isArray(obj[key])) obj[key] = [obj[key]];
        obj[key].push(val);
      } else {
        obj[key] = val;
      }
    }
    return obj;
  }

  const result = {
    transformedFrom: "XML",
    targetSystem: target.name,
    timestamp: new Date().toISOString(),
    data: elementToObj(doc.documentElement),
  };

  return JSON.stringify(result, null, 2);
}

function jsonToSimpleXml(json: string, target: SystemDefinition): string {
  try {
    const data = JSON.parse(json);
    const rootName = target.id.replace(/-/g, "_") + "_message";
    const lines: string[] = [`<?xml version="1.0" encoding="UTF-8"?>`];
    lines.push(`<${rootName}>`);
    lines.push(`  <TransformMetadata>`);
    lines.push(`    <TargetSystem>${target.name}</TargetSystem>`);
    lines.push(`    <Timestamp>${new Date().toISOString()}</Timestamp>`);
    lines.push(`  </TransformMetadata>`);
    objToXml(data, lines, "  ");
    lines.push(`</${rootName}>`);
    return lines.join("\n");
  } catch {
    return `<!-- Transform error -->\n${json}`;
  }
}

function objToXml(obj: any, lines: string[], indent: string): void {
  if (typeof obj !== "object" || obj === null) return;
  for (const [key, value] of Object.entries(obj)) {
    const safeKey = key.replace(/[^a-zA-Z0-9_]/g, "_");
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === "object" && item !== null) {
          lines.push(`${indent}<${safeKey}>`);
          objToXml(item, lines, indent + "  ");
          lines.push(`${indent}</${safeKey}>`);
        } else {
          lines.push(`${indent}<${safeKey}>${escapeXml(String(item))}</${safeKey}>`);
        }
      }
    } else if (typeof value === "object" && value !== null) {
      lines.push(`${indent}<${safeKey}>`);
      objToXml(value, lines, indent + "  ");
      lines.push(`${indent}</${safeKey}>`);
    } else {
      lines.push(`${indent}<${safeKey}>${escapeXml(String(value))}</${safeKey}>`);
    }
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function reformatJson(json: string, target: SystemDefinition): string {
  try {
    const data = JSON.parse(json);
    return JSON.stringify(
      {
        transformedPayload: {
          targetSystem: target.name,
          timestamp: new Date().toISOString(),
          data: data,
        },
      },
      null,
      2
    );
  } catch {
    return json;
  }
}

function reformatXml(xml: string, target: SystemDefinition): string {
  const timestamp = new Date().toISOString();
  const strippedXml = xml.replace(/<\?xml[^?]*\?>\s*/g, "").trim();
  return `<?xml version="1.0" encoding="UTF-8"?>
<TransformedMessage>
  <Header>
    <TargetSystem>${escapeXml(target.name)}</TargetSystem>
    <Timestamp>${timestamp}</Timestamp>
  </Header>
  <Payload>
    <![CDATA[
${strippedXml}
    ]]>
  </Payload>
</TransformedMessage>`;
}
