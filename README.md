# Connect Valores

Controle de boletos e pagamentos da Connect Academy: painel, baixa de boletos, resumo dos pagamentos e cadastro de clientes.

## Como funciona

- `index.html`: telas e estilo
- `app.js`: regras e telas do sistema
- `entrada.js`: login e ligação com o Supabase
- `palco.js`: abertura em tela cheia e fundo vivo do login, desenhados para a marca
- `img/`: logo oficial da Connect Academy
- `vendor/`: cópia fixa do supabase-js 2.120.0

Site estático. Antes de cada commit, rode `sh versionar.sh` para o navegador não misturar arquivos antigos e novos. Cada envio para a `main` atualiza o site no GitHub Pages.

## Dados

**Este repositório é público. Nunca coloque aqui planilhas, CNPJs, boletos ou senhas.**

Os dados ficam no Supabase, nas tabelas `cv_clientes`, `cv_acessos` e `cv_convites`, com RLS. A chave em `entrada.js` é a pública e, sozinha, não dá acesso a nada.

## Liberar uma pessoa

O acesso exige um código de uso único, criado no SQL Editor do Supabase:

```sql
with c as (select encode(extensions.gen_random_bytes(10), 'hex') as codigo)
, i as (
  insert into public.cv_convites (codigo_hash, email, expira_em)
  select encode(sha256(convert_to(codigo, 'UTF8')), 'hex'), lower('pessoa@empresa.com.br'), now() + interval '7 days' from c
)
select codigo from c;
```

A pessoa abre o site, escolhe **Primeiro acesso**, informa e-mail e código e cria a própria senha. O mesmo caminho serve para quem esqueceu a senha.

Para retirar o acesso: `delete from public.cv_acessos where email = 'pessoa@empresa.com.br';`
