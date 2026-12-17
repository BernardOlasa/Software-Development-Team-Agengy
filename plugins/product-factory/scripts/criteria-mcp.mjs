import { departments } from './company.mjs'
import { createInterface } from 'node:readline'

const supportedVersions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const criteria = {
  structure: 'Preserve project architecture and contracts. Verify integration, compatibility, and maintainability.',
  usability: 'Verify that users can complete the main tasks and recover from errors. Include accessibility when applicable.',
  security: 'Review access controls, data flows, secrets, and input/output risks in the code.',
  speed: 'When relevant, verify latency, efficiency, or performance hypotheses with evidence.',
  visual: 'Check consistency, readability, interface states, and responsiveness for the product.',
  legal: 'Identify applicable internet, privacy, consumer, contract, intellectual property, accessibility, cybersecurity, and cross-border requirements by country and globally. Distinguish requirements from assumptions and recommend qualified counsel when interpretation is material.',
  economics: 'Build transparent low, expected, and high budget scenarios covering scope, people, vendors, tools, infrastructure, licenses, operations, maintenance, updates, risks, and lifecycle costs. Cite assumptions and avoid invented prices.'
}

const tool = {
  name: 'get_criteria',
  description: 'Returns Product Development Factory delivery priorities and review criteria. A single area may be requested.',
  inputSchema: {
    type: 'object',
    properties: { area: { type: 'string', enum: Object.keys(criteria) } },
    additionalProperties: false
  },
  annotations: { readOnlyHint: true, openWorldHint: false }
}

const company = {
  name: 'get_company',
  description: 'List departments, leads, responsibilities and specialist roles.',
  inputSchema: { type:'object', properties:{}, additionalProperties:false },
  annotations: { readOnlyHint:true, openWorldHint:false }
}

function respond(payload) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...payload }) + '\n')
}

function error(id, code, message) {
  respond({ id, error: { code, message } })
}

function handleRequest({ id, method, params }) {
  switch (method) {
    case 'initialize':
      return respond({
        id,
        result: {
          protocolVersion: supportedVersions.includes(params?.protocolVersion)
            ? params.protocolVersion
            : supportedVersions[0],
          capabilities: { tools: {} },
          serverInfo: { name: 'product-factory-criteria', version: '0.1.0' }
        }
      })
    case 'ping':
      return respond({ id, result: {} })
    case 'tools/list':
      return respond({ id, result: { tools: [tool, company] } })
    case 'tools/call': {
      if (params?.name === company.name) {
        if (Object.keys(params.arguments??{}).length) return error(id,-32602,'No arguments expected')
        return respond({id,result:{content:[{type:'text',text:JSON.stringify(departments)}]}})
      }
      if (params?.name !== tool.name) return error(id, -32602, 'Unknown tool')

      const args = params.arguments ?? {}
      if (typeof args !== 'object' || Array.isArray(args) ||
        Object.keys(args).some(key => key !== 'area') ||
        ('area' in args && (typeof args.area !== 'string' || !Object.hasOwn(criteria, args.area)))) {
        return error(id, -32602, 'Use an area defined in the tool schema')
      }

      const areas = args.area ? [args.area] : Object.keys(criteria)
      const text = areas.map(area => `${Object.keys(criteria).indexOf(area) + 1}. ${area}: ${criteria[area]}`).join('\n')
      return respond({ id, result: { content: [{ type: 'text', text }] } })
    }
    default:
      return error(id, -32601, 'Unknown method')
  }
}

const stdin = createInterface({ input: process.stdin, crlfDelay: Infinity })
for await (const line of stdin) {
  let message
  try {
    message = JSON.parse(line)
  } catch {
    error(null, -32700, 'Invalid JSON')
    continue
  }

  if (message?.jsonrpc !== '2.0' || typeof message.method !== 'string') {
      error(null, -32600, 'Invalid request')
  } else if (Object.hasOwn(message, 'id')) {
    if (typeof message.id === 'string' || typeof message.id === 'number') {
      handleRequest(message)
    } else {
      error(null, -32600, 'Invalid identifier')
    }
  }
}
