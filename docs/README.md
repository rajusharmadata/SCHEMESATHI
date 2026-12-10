# SchemeSathi documentation

Read in this order if you are new to the project.

1. **[Getting started](getting-started.md)**: start PostgreSQL, run the server, log in, make your first request.
2. **[Architecture](architecture.md)**: the folder structure and the rules the code follows.
3. **[RAG implementation](rag-implementation.md)**: how a PDF becomes an answer. The most important document.
4. **[API reference](api-reference.md)**: every GraphQL query and mutation, plus the REST endpoints (login and PDF upload), with examples.
5. **[Database](database.md)**: every table and why it exists.
6. **[Security](security.md)**: how Google login and admin login work, who is an admin, and who can see what.
7. **[Frontend integration](frontend-integration.md)**: Apollo Client setup, the Google button, the admin login form.
8. **[Decisions and roadmap](decisions-and-roadmap.md)**: why things were chosen, known limits, and next steps.

## Words used in these documents

| Word | Meaning |
|---|---|
| **RAG** | Retrieval-Augmented Generation. First *find* the relevant text in our documents, then ask the AI to *write* an answer using only that text. |
| **Chunk** | A small piece of a document (about 1000 characters). We search chunks, not whole PDFs. |
| **Embedding** | A list of numbers that captures the *meaning* of a text. Texts with similar meaning have similar numbers. |
| **Vector store** | A database that can find "the chunks whose numbers are closest to this question". Ours is pgvector inside PostgreSQL. |
| **JWT / token** | The signed proof of login that our server gives after a successful login. The frontend sends it with every request. |
| **Google ID token** | The proof of identity Google gives the browser after "Sign in with Google". Our server exchanges it for our own token. |
| **Apollo Client** | The JavaScript library our React sites use to call the GraphQL API. |
| **GraphQL** | An API style where the caller asks for exactly the fields it needs, using one address (`/graphql`). |
| **Migration** | A numbered SQL file that changes the database. Flyway runs each file once. |
