# Mesa RPG

Plataforma de mesa virtual de RPG online (Vite + Firebase, JavaScript puro).

## Configuração

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie o arquivo de exemplo de variáveis de ambiente:

   ```bash
   cp .env.example .env
   ```

3. Preencha o `.env`:
   - **Firebase** — credenciais do seu projeto no [Firebase Console](https://console.firebase.google.com/) (`VITE_FIREBASE_*`).
   - **ImgBB** — a chave de API usada no upload de mapas e avatares vai em `VITE_IMGBB_API_KEY`. Gere a sua em [api.imgbb.com](https://api.imgbb.com/). Sem ela, o upload de imagens mostra o aviso "Configure VITE_IMGBB_API_KEY no .env".

   O `.env` está no `.gitignore` — **nunca faça commit dele**.

   > Observação: o Vite embute as variáveis `VITE_*` no bundle do navegador. Isso mantém as chaves fora do repositório, mas elas ainda ficam visíveis para quem inspeciona o site publicado.

4. Rode em desenvolvimento:

   ```bash
   npm run dev
   ```

5. Gere o build de produção:

   ```bash
   npm run build
   ```
