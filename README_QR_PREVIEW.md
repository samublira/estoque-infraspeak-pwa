# Preview isolado: leitura de QR Code

Versão experimental baseada no ZIP fornecido. **Não foi publicada no GitHub nem na Vercel.**

## Incluído
- Novo botão de leitura de QR e modal, sem remover acesso original.
- Câmera e leitura de imagem via `BarcodeDetector` quando suportado pelo navegador.
- Entrada manual, validação de material/BIN, cópia de código e link W4.
- Sem armazenamento de senhas, tokens, imagens ou saldos.

## Limites
- Navegadores sem `BarcodeDetector` não conseguem decodificar câmera/imagem nesta versão: entrada manual continua disponível.
- Não consulta API, não preenche automaticamente o campo do Infraspeak e não altera estoque.
- Validar regras de BIN/Z-CODE com cadastros reais antes de impressão de etiquetas.
- Testar no celular real e rodar testes de regressão antes de merge.

## Publicação segura
Crie uma branch `feature/qr-materials-preview` e envie os arquivos do ZIP nela. Confira o preview deployment da Vercel. **Não faça merge em `main` antes da homologação.**
