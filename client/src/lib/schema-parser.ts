export interface SchemaElement {
  name: string;
  type: string;
  minOccurs: number;
  maxOccurs: number | "unbounded";
  children: SchemaElement[];
  attributes: SchemaAttribute[];
  isChoice?: boolean;
  choiceElements?: SchemaElement[][];
  restriction?: {
    base: string;
    enumeration?: string[];
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    minInclusive?: number;
    maxInclusive?: number;
  };
}

export interface SchemaAttribute {
  name: string;
  type: string;
  use: "required" | "optional";
  fixed?: string;
  defaultValue?: string;
}

export interface WsdlOperation {
  name: string;
  inputMessage: string;
  outputMessage: string;
  inputElement?: SchemaElement;
  outputElement?: SchemaElement;
}

export interface ParseResult {
  type: "xsd" | "wsdl";
  rootElements: SchemaElement[];
  operations?: WsdlOperation[];
  targetNamespace?: string;
}

export interface GeneratedTestCase {
  id: string;
  name: string;
  description: string;
  xml: string;
  category: "request" | "response" | "element";
}

const XSD_NS = "http://www.w3.org/2001/XMLSchema";
const WSDL_NS = "http://schemas.xmlsoap.org/wsdl/";
const SOAP_NS = "http://schemas.xmlsoap.org/wsdl/soap/";

function getLocalName(tagName: string): string {
  const idx = tagName.indexOf(":");
  return idx >= 0 ? tagName.substring(idx + 1) : tagName;
}

function stripPrefix(typeName: string): string {
  const idx = typeName.indexOf(":");
  return idx >= 0 ? typeName.substring(idx + 1) : typeName;
}

function xsdChildren(parent: Element, localName: string): Element[] {
  const result: Element[] = [];
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i];
    if (getLocalName(child.tagName) === localName) {
      result.push(child);
    }
  }
  return result;
}

function findXsdChild(parent: Element, localName: string): Element | null {
  const children = xsdChildren(parent, localName);
  return children.length > 0 ? children[0] : null;
}

export function parseSchema(xmlText: string): ParseResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");

  const parseError = doc.querySelector("parsererror");
  if (parseError) {
    throw new Error("Invalid XML: " + (parseError.textContent?.substring(0, 200) || "parse error"));
  }

  const root = doc.documentElement;
  const rootLocal = getLocalName(root.tagName);

  if (rootLocal === "definitions" || rootLocal === "description") {
    return parseWsdl(doc, xmlText);
  }

  return parseXsd(doc);
}

function parseXsd(doc: Document): ParseResult {
  const root = doc.documentElement;
  const targetNamespace = root.getAttribute("targetNamespace") || undefined;

  const typeMap = buildTypeMap(root);
  const rootElements: SchemaElement[] = [];

  const elementNodes = xsdChildren(root, "element");
  for (const el of elementNodes) {
    rootElements.push(parseElement(el, typeMap));
  }

  return { type: "xsd", rootElements, targetNamespace };
}

function parseWsdl(doc: Document, xmlText: string): ParseResult {
  const root = doc.documentElement;
  const targetNamespace = root.getAttribute("targetNamespace") || undefined;

  const typeMap = new Map<string, Element>();
  const elementMap = new Map<string, SchemaElement>();

  const typesSection = findXsdChild(root, "types");
  if (typesSection) {
    const schemas = xsdChildren(typesSection, "schema");
    for (const schema of schemas) {
      buildTypeMapInto(schema, typeMap);
      const elements = xsdChildren(schema, "element");
      for (const el of elements) {
        const name = el.getAttribute("name");
        if (name) {
          elementMap.set(name, parseElement(el, typeMap));
        }
      }
    }
  }

  const operations: WsdlOperation[] = [];
  const messages = new Map<string, { name: string; isElement: boolean }>();

  const messageNodes = xsdChildren(root, "message");
  for (const msg of messageNodes) {
    const name = msg.getAttribute("name") || "";
    const partEl = findXsdChild(msg, "part");
    if (partEl) {
      const elementAttr = partEl.getAttribute("element");
      const typeAttr = partEl.getAttribute("type");
      if (elementAttr) {
        messages.set(name, { name: stripPrefix(elementAttr), isElement: true });
      } else if (typeAttr) {
        messages.set(name, { name: stripPrefix(typeAttr), isElement: false });
      }
    }
  }

  function resolveMessageElement(msgInfo: { name: string; isElement: boolean } | undefined, fallbackName: string): SchemaElement {
    if (!msgInfo) return createPlaceholderElement(fallbackName);
    if (msgInfo.isElement) {
      return elementMap.get(msgInfo.name) || createPlaceholderElement(msgInfo.name);
    }
    const typeDef = typeMap.get(msgInfo.name);
    if (typeDef) {
      const wrapper: SchemaElement = {
        name: fallbackName,
        type: "complex",
        minOccurs: 1,
        maxOccurs: 1,
        children: [],
        attributes: [],
      };
      const tagLocal = getLocalName(typeDef.tagName);
      if (tagLocal === "complexType") {
        parseComplexTypeInto(typeDef, wrapper, typeMap, 0);
      } else if (tagLocal === "simpleType") {
        parseSimpleTypeInto(typeDef, wrapper);
      }
      return wrapper;
    }
    return createPlaceholderElement(msgInfo.name || fallbackName);
  }

  const portTypes = xsdChildren(root, "portType");
  for (const pt of portTypes) {
    const ops = xsdChildren(pt, "operation");
    for (const op of ops) {
      const opName = op.getAttribute("name") || "";
      const inputEl = findXsdChild(op, "input");
      const outputEl = findXsdChild(op, "output");

      const inputMsg = inputEl ? stripPrefix(inputEl.getAttribute("message") || "") : "";
      const outputMsg = outputEl ? stripPrefix(outputEl.getAttribute("message") || "") : "";

      operations.push({
        name: opName,
        inputMessage: inputMsg,
        outputMessage: outputMsg,
        inputElement: resolveMessageElement(messages.get(inputMsg), opName + "Request"),
        outputElement: resolveMessageElement(messages.get(outputMsg), opName + "Response"),
      });
    }
  }

  const rootElements = Array.from(elementMap.values());

  return { type: "wsdl", rootElements, operations, targetNamespace };
}

function createPlaceholderElement(name: string): SchemaElement {
  return {
    name,
    type: "complex",
    minOccurs: 1,
    maxOccurs: 1,
    children: [],
    attributes: [],
  };
}

function buildTypeMap(schemaRoot: Element): Map<string, Element> {
  const map = new Map<string, Element>();
  buildTypeMapInto(schemaRoot, map);
  return map;
}

function buildTypeMapInto(schemaRoot: Element, map: Map<string, Element>): void {
  const complexTypes = xsdChildren(schemaRoot, "complexType");
  for (const ct of complexTypes) {
    const name = ct.getAttribute("name");
    if (name) map.set(name, ct);
  }

  const simpleTypes = xsdChildren(schemaRoot, "simpleType");
  for (const st of simpleTypes) {
    const name = st.getAttribute("name");
    if (name) map.set(name, st);
  }
}

function parseElement(el: Element, typeMap: Map<string, Element>, depth: number = 0): SchemaElement {
  const name = el.getAttribute("name") || "element";
  const typeName = el.getAttribute("type") || "";
  const minOccurs = parseInt(el.getAttribute("minOccurs") || "1", 10);
  const maxOccursStr = el.getAttribute("maxOccurs") || "1";
  const maxOccurs = maxOccursStr === "unbounded" ? "unbounded" as const : parseInt(maxOccursStr, 10);

  const result: SchemaElement = {
    name,
    type: stripPrefix(typeName) || "complex",
    minOccurs,
    maxOccurs,
    children: [],
    attributes: [],
  };

  if (depth > 10) return result;

  const inlineCT = findXsdChild(el, "complexType");
  if (inlineCT) {
    parseComplexTypeInto(inlineCT, result, typeMap, depth);
  } else if (typeName) {
    const stripped = stripPrefix(typeName);
    const typeDef = typeMap.get(stripped);
    if (typeDef) {
      const tagLocal = getLocalName(typeDef.tagName);
      if (tagLocal === "complexType") {
        parseComplexTypeInto(typeDef, result, typeMap, depth);
      } else if (tagLocal === "simpleType") {
        parseSimpleTypeInto(typeDef, result);
      }
    }
  }

  const inlineST = findXsdChild(el, "simpleType");
  if (inlineST) {
    parseSimpleTypeInto(inlineST, result);
  }

  return result;
}

function parseComplexTypeInto(
  ct: Element,
  target: SchemaElement,
  typeMap: Map<string, Element>,
  depth: number
): void {
  const attrs = xsdChildren(ct, "attribute");
  for (const attr of attrs) {
    target.attributes.push({
      name: attr.getAttribute("name") || "",
      type: stripPrefix(attr.getAttribute("type") || "string"),
      use: (attr.getAttribute("use") as "required" | "optional") || "optional",
      fixed: attr.getAttribute("fixed") || undefined,
      defaultValue: attr.getAttribute("default") || undefined,
    });
  }

  const sequence = findXsdChild(ct, "sequence");
  if (sequence) {
    const childEls = xsdChildren(sequence, "element");
    for (const childEl of childEls) {
      target.children.push(parseElement(childEl, typeMap, depth + 1));
    }
    const choices = xsdChildren(sequence, "choice");
    for (const choice of choices) {
      parseChoiceInto(choice, target, typeMap, depth);
    }
  }

  const all = findXsdChild(ct, "all");
  if (all) {
    const childEls = xsdChildren(all, "element");
    for (const childEl of childEls) {
      target.children.push(parseElement(childEl, typeMap, depth + 1));
    }
  }

  const choice = findXsdChild(ct, "choice");
  if (choice && !sequence) {
    parseChoiceInto(choice, target, typeMap, depth);
  }

  const complexContent = findXsdChild(ct, "complexContent");
  if (complexContent) {
    const extension = findXsdChild(complexContent, "extension");
    if (extension) {
      const baseName = stripPrefix(extension.getAttribute("base") || "");
      const baseType = typeMap.get(baseName);
      if (baseType) {
        parseComplexTypeInto(baseType, target, typeMap, depth + 1);
      }
      const extSequence = findXsdChild(extension, "sequence");
      if (extSequence) {
        const childEls = xsdChildren(extSequence, "element");
        for (const childEl of childEls) {
          target.children.push(parseElement(childEl, typeMap, depth + 1));
        }
      }
      const extAttrs = xsdChildren(extension, "attribute");
      for (const attr of extAttrs) {
        target.attributes.push({
          name: attr.getAttribute("name") || "",
          type: stripPrefix(attr.getAttribute("type") || "string"),
          use: (attr.getAttribute("use") as "required" | "optional") || "optional",
          fixed: attr.getAttribute("fixed") || undefined,
          defaultValue: attr.getAttribute("default") || undefined,
        });
      }
    }
  }

  const simpleContent = findXsdChild(ct, "simpleContent");
  if (simpleContent) {
    const extension = findXsdChild(simpleContent, "extension");
    if (extension) {
      target.type = stripPrefix(extension.getAttribute("base") || "string");
      const extAttrs = xsdChildren(extension, "attribute");
      for (const attr of extAttrs) {
        target.attributes.push({
          name: attr.getAttribute("name") || "",
          type: stripPrefix(attr.getAttribute("type") || "string"),
          use: (attr.getAttribute("use") as "required" | "optional") || "optional",
          fixed: attr.getAttribute("fixed") || undefined,
          defaultValue: attr.getAttribute("default") || undefined,
        });
      }
    }
  }
}

function parseChoiceInto(
  choice: Element,
  target: SchemaElement,
  typeMap: Map<string, Element>,
  depth: number
): void {
  const choiceGroups: SchemaElement[][] = [];
  const childEls = xsdChildren(choice, "element");
  for (const childEl of childEls) {
    choiceGroups.push([parseElement(childEl, typeMap, depth + 1)]);
  }
  const sequences = xsdChildren(choice, "sequence");
  for (const seq of sequences) {
    const group: SchemaElement[] = [];
    const seqEls = xsdChildren(seq, "element");
    for (const el of seqEls) {
      group.push(parseElement(el, typeMap, depth + 1));
    }
    choiceGroups.push(group);
  }

  target.isChoice = true;
  target.choiceElements = choiceGroups;

  if (choiceGroups.length > 0) {
    for (const el of choiceGroups[0]) {
      target.children.push(el);
    }
  }
}

function parseSimpleTypeInto(st: Element, target: SchemaElement): void {
  const restriction = findXsdChild(st, "restriction");
  if (restriction) {
    const base = stripPrefix(restriction.getAttribute("base") || "string");
    const enums = xsdChildren(restriction, "enumeration").map((e) => e.getAttribute("value") || "");
    const minLenEl = findXsdChild(restriction, "minLength");
    const maxLenEl = findXsdChild(restriction, "maxLength");
    const patternEl = findXsdChild(restriction, "pattern");
    const minIncEl = findXsdChild(restriction, "minInclusive");
    const maxIncEl = findXsdChild(restriction, "maxInclusive");

    target.restriction = {
      base,
      enumeration: enums.length > 0 ? enums : undefined,
      minLength: minLenEl ? parseInt(minLenEl.getAttribute("value") || "0") : undefined,
      maxLength: maxLenEl ? parseInt(maxLenEl.getAttribute("value") || "255") : undefined,
      pattern: patternEl ? patternEl.getAttribute("value") || undefined : undefined,
      minInclusive: minIncEl ? parseFloat(minIncEl.getAttribute("value") || "0") : undefined,
      maxInclusive: maxIncEl ? parseFloat(maxIncEl.getAttribute("value") || "100") : undefined,
    };
    target.type = base;
  }
}

function sampleValueForType(type: string, name: string, restriction?: SchemaElement["restriction"]): string {
  if (restriction?.enumeration && restriction.enumeration.length > 0) {
    return restriction.enumeration[0];
  }

  const lower = type.toLowerCase();
  const nameLower = name.toLowerCase();

  if (lower === "string" || lower === "normalizedstring" || lower === "token") {
    if (nameLower.includes("email")) return "user@example.com";
    if (nameLower.includes("phone") || nameLower.includes("tel")) return "+1-555-0100";
    if (nameLower.includes("name") && nameLower.includes("first")) return "John";
    if (nameLower.includes("name") && nameLower.includes("last")) return "Doe";
    if (nameLower.includes("name")) return "SampleName";
    if (nameLower.includes("address")) return "123 Main Street";
    if (nameLower.includes("city")) return "New York";
    if (nameLower.includes("state")) return "NY";
    if (nameLower.includes("country")) return "US";
    if (nameLower.includes("zip") || nameLower.includes("postal")) return "10001";
    if (nameLower.includes("url") || nameLower.includes("uri")) return "https://example.com";
    if (nameLower.includes("description") || nameLower.includes("comment")) return "Sample description text";
    if (nameLower.includes("id")) return "ID-001";
    if (nameLower.includes("code")) return "CODE01";
    if (nameLower.includes("status")) return "Active";
    if (nameLower.includes("type")) return "Standard";
    if (nameLower.includes("currency")) return "USD";
    return "sample_" + name;
  }

  if (lower === "int" || lower === "integer" || lower === "long" || lower === "short" || lower === "nonpositiveinteger" || lower === "nonnegativeinteger" || lower === "positiveinteger" || lower === "negativeinteger" || lower === "unsignedint" || lower === "unsignedlong" || lower === "unsignedshort") {
    if (nameLower.includes("quantity") || nameLower.includes("qty")) return "10";
    if (nameLower.includes("age")) return "30";
    if (nameLower.includes("year")) return "2025";
    if (nameLower.includes("count")) return "5";
    if (restriction?.minInclusive !== undefined) return String(restriction.minInclusive);
    return "1";
  }

  if (lower === "decimal" || lower === "float" || lower === "double") {
    if (nameLower.includes("price") || nameLower.includes("amount") || nameLower.includes("total")) return "99.99";
    if (nameLower.includes("rate") || nameLower.includes("percent")) return "5.5";
    return "0.00";
  }

  if (lower === "boolean") return "true";
  if (lower === "date") return "2025-01-15";
  if (lower === "datetime" || lower === "datetimestamp") return "2025-01-15T10:30:00Z";
  if (lower === "time") return "10:30:00";
  if (lower === "base64binary") return "SGVsbG8gV29ybGQ=";
  if (lower === "hexbinary") return "48656C6C6F";
  if (lower === "anyuri") return "https://example.com";
  if (lower === "qname") return "ns:localName";
  if (lower === "byte" || lower === "unsignedbyte") return "127";
  if (lower === "gday") return "---15";
  if (lower === "gmonth") return "--01";
  if (lower === "gmonthday") return "--01-15";
  if (lower === "gyear") return "2025";
  if (lower === "gyearmonth") return "2025-01";
  if (lower === "duration") return "P1Y2M3DT10H30M";

  return "value";
}

export function generateXmlFromElement(
  element: SchemaElement,
  indent: string = "",
  namespace?: string,
  variant: "normal" | "min" | "max" = "normal"
): string {
  const lines: string[] = [];

  const attrStr = element.attributes
    .filter((a) => a.use === "required" || variant !== "min")
    .map((a) => {
      const val = a.fixed || a.defaultValue || sampleValueForType(a.type, a.name);
      return ` ${a.name}="${val}"`;
    })
    .join("");

  const nsAttr = namespace && indent === "" ? ` xmlns="${namespace}"` : "";

  const repeatCount = variant === "max"
    ? (element.maxOccurs === "unbounded" ? 2 : Math.min(element.maxOccurs, 2))
    : variant === "min"
      ? Math.max(element.minOccurs, 1)
      : 1;

  for (let r = 0; r < repeatCount; r++) {
    const childrenToRender = variant === "min"
      ? element.children.filter((c) => c.minOccurs > 0)
      : element.children;

    if (childrenToRender.length === 0 && !element.isChoice) {
      const val = sampleValueForType(element.type, element.name, element.restriction);
      lines.push(`${indent}<${element.name}${nsAttr}${attrStr}>${val}</${element.name}>`);
    } else {
      lines.push(`${indent}<${element.name}${nsAttr}${attrStr}>`);

      if (element.isChoice && element.choiceElements && element.choiceElements.length > 0) {
        if (variant === "max") {
          for (let ci = 0; ci < element.choiceElements.length; ci++) {
            const group = element.choiceElements[ci];
            lines.push(`${indent}  <!-- Choice option ${ci + 1} (only one is valid per instance) -->`);
            for (const child of group) {
              lines.push(generateXmlFromElement(child, indent + "  ", undefined, variant));
            }
          }
        } else {
          const choiceGroup = element.choiceElements[0];
          for (const child of choiceGroup) {
            lines.push(generateXmlFromElement(child, indent + "  ", undefined, variant));
          }
        }
      } else {
        for (const child of childrenToRender) {
          lines.push(generateXmlFromElement(child, indent + "  ", undefined, variant));
        }
      }

      lines.push(`${indent}</${element.name}>`);
    }
  }

  return lines.join("\n");
}

export function generateTestCases(parseResult: ParseResult): GeneratedTestCase[] {
  const cases: GeneratedTestCase[] = [];
  let counter = 0;

  if (parseResult.type === "wsdl" && parseResult.operations) {
    for (const op of parseResult.operations) {
      if (op.inputElement) {
        const soapRequest = wrapInSoapEnvelope(
          generateXmlFromElement(op.inputElement, "      ", parseResult.targetNamespace)
        );
        cases.push({
          id: `tc-${++counter}`,
          name: `${op.name} - SOAP Request`,
          description: `SOAP request envelope for the ${op.name} operation`,
          xml: soapRequest,
          category: "request",
        });

        cases.push({
          id: `tc-${++counter}`,
          name: `${op.name} - Request (Minimal)`,
          description: `Minimal required fields only for ${op.name}`,
          xml: wrapInSoapEnvelope(
            generateXmlFromElement(op.inputElement, "      ", parseResult.targetNamespace, "min")
          ),
          category: "request",
        });

        cases.push({
          id: `tc-${++counter}`,
          name: `${op.name} - Request (Full)`,
          description: `All fields populated including optional and repeated elements for ${op.name}`,
          xml: wrapInSoapEnvelope(
            generateXmlFromElement(op.inputElement, "      ", parseResult.targetNamespace, "max")
          ),
          category: "request",
        });
      }

      if (op.outputElement) {
        const soapResponse = wrapInSoapEnvelope(
          generateXmlFromElement(op.outputElement, "      ", parseResult.targetNamespace)
        );
        cases.push({
          id: `tc-${++counter}`,
          name: `${op.name} - SOAP Response`,
          description: `Expected SOAP response envelope for the ${op.name} operation`,
          xml: soapResponse,
          category: "response",
        });
      }
    }
  }

  for (const rootEl of parseResult.rootElements) {
    cases.push({
      id: `tc-${++counter}`,
      name: `${rootEl.name} - Standard`,
      description: `Standard sample XML for ${rootEl.name} with typical values`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>\n` +
        generateXmlFromElement(rootEl, "", parseResult.targetNamespace),
      category: "element",
    });

    cases.push({
      id: `tc-${++counter}`,
      name: `${rootEl.name} - Minimal`,
      description: `Minimal required fields for ${rootEl.name}`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>\n` +
        generateXmlFromElement(rootEl, "", parseResult.targetNamespace, "min"),
      category: "element",
    });

    if (rootEl.children.length > 0 || rootEl.attributes.length > 0) {
      cases.push({
        id: `tc-${++counter}`,
        name: `${rootEl.name} - Full`,
        description: `All fields populated for ${rootEl.name} including optional and repeated elements`,
        xml: `<?xml version="1.0" encoding="UTF-8"?>\n` +
          generateXmlFromElement(rootEl, "", parseResult.targetNamespace, "max"),
        category: "element",
      });
    }
  }

  return cases;
}

function wrapInSoapEnvelope(bodyContent: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Header/>
  <soap:Body>
${bodyContent}
  </soap:Body>
</soap:Envelope>`;
}
