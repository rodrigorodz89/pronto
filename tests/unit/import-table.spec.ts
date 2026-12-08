import { describe, expect, it } from 'vitest'
import {
  CLIENT_COLUMNS, PRODUCT_COLUMNS, decodeText, detectColumns, detectDelimiter, parseCSV,
  parseLocaleNumber, rowsToClients,
} from '@/lib/import-table'

const tabela = (csv: string) => parseCSV(csv, detectDelimiter(csv.split('\n')[0]))

describe('importação de clientes (fork Duollab)', () => {
  it('planilha brasileira do Excel: ";" e cabeçalhos em português', () => {
    const [h, ...rows] = tabela('Nome;Telefone;E-mail;Observações\nJoão Silva;(11) 98888-7777;joao@x.com;Prefere tesoura\n')
    const cols = detectColumns(h, CLIENT_COLUMNS)
    expect(cols).toMatchObject({ name: 0, phone: 1, email: 2, notes: 3, lastName: -1 })
    expect(rowsToClients(h, rows, cols)).toEqual([
      { name: 'João Silva', phone: '(11) 98888-7777', email: 'joao@x.com', notes: 'Prefere tesoura' },
    ])
  })

  it('o arquivo em inglês continua funcionando', () => {
    const [h] = tabela('Client Name,Mobile,Email\nAna,555,a@x.com')
    expect(detectColumns(h, CLIENT_COLUMNS)).toMatchObject({ name: 0, phone: 1, email: 2 })
  })

  it('junta nome e sobrenome quando vêm separados', () => {
    const [h, ...rows] = tabela('Sobrenome,Nome,Celular\nSilva,João,11999990000')
    const cols = detectColumns(h, CLIENT_COLUMNS)
    expect(cols).toMatchObject({ name: 1, lastName: 0, phone: 2 })
    expect(rowsToClients(h, rows, cols)[0].name).toBe('João Silva')
  })

  it('não junta quando a coluna já é o nome completo', () => {
    const [h, ...rows] = tabela('Nome completo,Sobrenome\nJoão Silva,Silva')
    expect(rowsToClients(h, rows, detectColumns(h, CLIENT_COLUMNS))[0].name).toBe('João Silva')
  })

  it('cabeçalho sem acento, em maiúsculas ou com WhatsApp', () => {
    const [h] = tabela('CLIENTE;WHATSAPP;OBS\nx;y;z')
    expect(detectColumns(h, CLIENT_COLUMNS)).toMatchObject({ name: 0, phone: 1, notes: 2 })
  })

  it('CSV salvo pelo Excel em ANSI não estraga os acentos', () => {
    const ansi = new Uint8Array([0x4e, 0x6f, 0x6d, 0x65, 0x3b, 0x4f, 0x62, 0x73, 0x0a, 0x4a, 0x6f, 0xe3, 0x6f, 0x3b, 0xe9]) // "Nome;Obs\nJoão;é"
    expect(decodeText(ansi)).toBe('Nome;Obs\nJoão;é')
    expect(decodeText(new TextEncoder().encode('﻿Nome'))).toBe('Nome')
  })

  it('aspas, vírgula dentro do campo e tabulação', () => {
    expect(tabela('Nome,Obs\n"Silva, João","diz ""oi"""')).toEqual([['Nome', 'Obs'], ['Silva, João', 'diz "oi"']])
    expect(detectDelimiter('Nome\tTelefone')).toBe('\t')
    expect(detectDelimiter('"Silva, João";Telefone')).toBe(';')
  })
})

describe('importação de produtos (fork Duollab)', () => {
  it('cabeçalhos em português, sem confundir código de barras com código nem custo com venda', () => {
    const h = ['Código de barras', 'Código', 'Produto', 'Categoria', 'Unidade', 'Qtd', 'Preço de custo', 'Preço de venda', 'Descrição']
    expect(detectColumns(h, PRODUCT_COLUMNS)).toEqual({
      barcode: 0, sku: 1, name: 2, category: 3, unit: 4, quantity: 5, cost_price: 6, sell_price: 7, description: 8,
    })
  })

  it('"Preço" sozinho é o de venda, mesmo com "Preço custo (R$)" antes', () => {
    const cols = detectColumns(['Nome', 'Preço custo (R$)', 'Preço (R$)'], PRODUCT_COLUMNS)
    expect(cols).toMatchObject({ name: 0, cost_price: 1, sell_price: 2 })
  })

  it('o modelo em inglês do Pronto continua funcionando', () => {
    const h = ['Name', 'SKU', 'Barcode', 'Category', 'Unit', 'Quantity', 'Cost price', 'Sell price', 'Description']
    expect(detectColumns(h, PRODUCT_COLUMNS)).toEqual({
      name: 0, sku: 1, barcode: 2, category: 3, unit: 4, quantity: 5, cost_price: 6, sell_price: 7, description: 8,
    })
  })

  it('"Unidades" não vira a coluna de unidade de medida por engano', () => {
    expect(detectColumns(['Nome', 'Unidades em estoque'], PRODUCT_COLUMNS)).toMatchObject({ unit: -1, quantity: 1 })
  })
})

describe('números do jeito brasileiro', () => {
  it.each([
    ['R$ 1.234,50', 1234.5],
    ['12,5', 12.5],
    ['45', 45],
    ['1,234.50', 1234.5],
    ['1.234.567', 1234567],
    ['10 un', 10],
    ['', null],
    ['abc', null],
    [7.25, 7.25],
  ])('%s → %s', (entrada, esperado) => {
    expect(parseLocaleNumber(entrada)).toBe(esperado)
  })
})
