/**
 * The page shown when the app fails in a way the user cannot fix. It has no
 * message keys, because the failure may come before the texts load.
 */
export function UnexpectedErrorPage() {
  return (
    <main>
      <h1>
        <span lang="pt-BR">Algo deu errado.</span>{' '}
        <span lang="en">Something went wrong.</span>
      </h1>
      <p lang="pt-BR">Recarregue a página para tentar de novo.</p>
      <p lang="en">Reload the page to try again.</p>
    </main>
  );
}
