import { describe, expect, it } from 'vitest'
import { crc16, normalizePixKey, pixPayload, pixText } from '@/lib/pix'

describe('Pix BR Code (fork Duollab)', () => {
  it('CRC16-CCITT confere com o valor de referência', () => {
    expect(crc16('123456789')).toBe('29B1')
  })

  it('reproduz o exemplo do manual do BR Code (chave aleatória, sem valor)', () => {
    expect(
      pixPayload({ key: '123e4567-e12b-12d1-a456-426655440000', name: 'Fulano de Tal', city: 'BRASILIA' }),
    ).toBe('00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D')
  })

  it('com valor, txid e nome acentuado', () => {
    const p = pixPayload({ key: '(11) 99999-8888', name: 'Barbearia São João do Corte Fino', city: 'São Paulo', amount: 70, txid: 'V-123 abc' })
    expect(p).toContain('0114+5511999998888')
    expect(p).toContain('540570.00')
    expect(p).toContain('5925Barbearia Sao Joao do Cor')
    expect(p).toContain('6009Sao Paulo')
    expect(p).toContain('62110507V123abc')
    expect(p.slice(-8, -4)).toBe('6304')
    expect(crc16(p.slice(0, -4))).toBe(p.slice(-4))
  })

  it('reconhece os tipos de chave', () => {
    expect(normalizePixKey('Zé@Exemplo.com.br')).toEqual({ key: 'zé@exemplo.com.br', type: 'email' })
    expect(normalizePixKey('529.982.247-25')).toEqual({ key: '52998224725', type: 'cpf' })
    expect(normalizePixKey('12.345.678/0001-95')).toEqual({ key: '12345678000195', type: 'cnpj' })
    expect(normalizePixKey('11 98888-7777')).toEqual({ key: '+5511988887777', type: 'phone' })
    expect(normalizePixKey('+55 (21) 3333-4444')).toEqual({ key: '+552133334444', type: 'phone' })
    expect(normalizePixKey('abc')).toBeNull()
    expect(() => pixPayload({ key: 'x', name: 'a', city: 'b' })).toThrow()
  })

  it('texto sem acento e no limite', () => {
    expect(pixText('Ação & Cia — Ltda', 25)).toBe('Acao & Cia Ltda')
  })
})
