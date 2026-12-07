import { createInterface } from 'node:readline'

const supportedVersions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const criteria = {
  estrutura: 'Preserve arquitetura e contratos do projeto. Verifique integração, compatibilidade e manutenção.',
  usabilidade: 'Verifique se o público consegue concluir as tarefas principais e recuperar erros. Inclua acessibilidade quando aplicável.',
  seguranca: 'Revise controles de acesso, fluxos de dados, segredos e riscos de entrada e saída no código.',
  agilidade: 'Quando pertinente, verifique latência, eficiência ou hipóteses de desempenho com evidências.',
  visual: 'Confira consistência, legibilidade, estados de interface e responsividade conforme o produto.'
}

const tool = {
  name: 'consultar_criterios',
  description: 'Retorna as prioridades de entrega da Fábrica de Produto e os critérios de revisão. Pode consultar uma única área.',
  inputSchema: {
    type: 'object',
    properties: { area: { type: 'string', enum: Object.keys(criteria) } },
    additionalProperties: false
  },
  annotations: { readOnlyHint: true, openWorldHint: false }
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
          serverInfo: { name: 'fabrica-criterios', version: '0.1.0' }
        }
      })
    case 'ping':
      return respond({ id, result: {} })
    case 'tools/list':
      return respond({ id, result: { tools: [tool] } })
    case 'tools/call': {
      if (params?.name !== tool.name) return error(id, -32602, 'Ferramenta desconhecida')

      const args = params.arguments ?? {}
      if (typeof args !== 'object' || Array.isArray(args) ||
        Object.keys(args).some(key => key !== 'area') ||
        ('area' in args && (typeof args.area !== 'string' || !Object.hasOwn(criteria, args.area)))) {
        return error(id, -32602, 'Use uma área definida no esquema da ferramenta')
      }

      const areas = args.area ? [args.area] : Object.keys(criteria)
      const text = areas.map(area => `${Object.keys(criteria).indexOf(area) + 1}. ${area}: ${criteria[area]}`).join('\n')
      return respond({ id, result: { content: [{ type: 'text', text }] } })
    }
    default:
      return error(id, -32601, 'Método desconhecido')
  }
}

const stdin = createInterface({ input: process.stdin, crlfDelay: Infinity })
for await (const line of stdin) {
  let message
  try {
    message = JSON.parse(line)
  } catch {
    error(null, -32700, 'JSON inválido')
    continue
  }

  if (message?.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    error(null, -32600, 'Requisição inválida')
  } else if (Object.hasOwn(message, 'id')) {
    if (typeof message.id === 'string' || typeof message.id === 'number') {
      handleRequest(message)
    } else {
      error(null, -32600, 'Identificador inválido')
    }
  }
}
