# UC-I18-001: Escolher o idioma da interface

> **Resumo.** O Takt abre no idioma do navegador, português ou inglês, e o usuário pode trocar a qualquer momento. A troca muda os textos da interface, os formatos de número e de hora e a fábrica de exemplo, mas nunca o que o usuário criou nem os números do resultado.

Atualizado em 16/12/2026 · Marco 2 · Decisões: [PDR-0016](../../pdr/0016-idiomas.md).

| Campo | Valor |
| --- | --- |
| Ator principal | Usuário (aluno ou professor), sem login até o marco 4 |
| Escopo | `takt-web-app`, caixa-preta |
| Nível | Objetivo do usuário |
| Interessados | **Aluno e professor de fora do Brasil:** usar o Takt em inglês. **Portfólio:** mostrar o produto bilíngue desde a primeira tela. |
| Pré-condições | Nenhuma. |
| Garantia mínima | Nenhum texto aparece como código ou chave de tradução; os códigos de erro e de aviso do motor aparecem traduzidos (RN-I18-004, aplicada também aos avisos nos [códigos](../rules/README.md#códigos-de-erro)). |
| Garantia de sucesso | Toda a interface, os avisos e a fábrica de exemplo aparecem no idioma escolhido, e a escolha vale nas próximas visitas. |
| Gatilho | O usuário abre o Takt ou escolhe outro idioma. |
| Regras e decisões | [RN-I18-001 a 004](../rules/i18n.md) |

## Cenário principal

1. Na primeira visita, o Takt abre no idioma do navegador: português, inglês, ou português quando o navegador não está em nenhum dos dois (RN-I18-001).
2. O usuário escolhe o outro idioma.
3. A interface troca todos os textos, o formato dos números (vírgula ou ponto decimal) e do relógio simulado, e os nomes da fábrica de exemplo, sem recarregar a página, sem perder o resultado nem a reprodução em curso.
4. Nas visitas seguintes, o Takt abre no idioma escolhido, guardado no navegador até o login existir (marco 4); depois, vale o do perfil (RN-I18-001).

## Extensões

- **4a.** O navegador não deixa guardar a preferência: cada visita abre no idioma do navegador, como na primeira, e a troca continua valendo até a página fechar.

## Em aberto

Nenhuma decisão de produto.
