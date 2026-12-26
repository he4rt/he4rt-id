import { panelUrls } from '../../../lib/urls';

const index = panelUrls.developers;
const show = (id: number) => index() + '/' + id;

export const urls = {
    index,
    create: () => index() + '/create',
    show,
    profile: (id: number) => show(id) + '/profile',
    rotate: (id: number) => show(id) + '/secrets',
    disable: show,
    draftGuide: () => '/docs/api/mcp#experimente-uma-tarefa',
    environmentGuide: () => '/docs/apps/registro#preencha-o-formulário',
    callbackGuide: () => '/docs/apps/registro#escolha-a-url-de-retorno',
    publicationGuide: () => '/docs/apps/registro#apresente-o-projeto',
    credentialsGuide: () => '/docs/apps/registro#guarde-as-credenciais',
    reviewGuide: () => '/docs/apps/registro#saiba-quando-o-login-começa-a-funcionar',
    productionGuide: () => '/docs/apps/publicacao#registre-a-versão-pública',
    libraryGuide: () => '/docs/api/discovery#confira-as-opções-da-biblioteca',
    compareGuide: () => '/docs/apps/retorno#confira-o-endereço-no-painel',
    stateGuide: () => '/docs/ajuda/faq#por-que-o-painel-gerou-um-state-diferente-do-meu-app',
    testGuide: () => '/docs/apps/retorno#teste-pelo-seu-app',
    authorizationGuide: () => '/docs/api/authorize#monte-o-pedido',
    responseGuide: () => '/docs/api/authorize#trate-o-retorno',
    tokenGuide: () => '/docs/api/token#envie-o-formulário',
    identityGuide: () => '/docs/login/identidade#valide-a-resposta-no-servidor',
    errorsGuide: () => '/docs/ajuda/erros#localize-a-falha',
    rotationGuide: () => '/docs/apps/credenciais#troque-o-segredo',
    disableGuide: () => '/docs/apps/credenciais#desative-um-cadastro',
    discovery: (issuer: string) => new URL('/.well-known/openid-configuration', issuer).href,
    authorization: (issuer: string, params: URLSearchParams) => {
        const url = new URL('/authorize', issuer);
        url.search = params.toString();
        return url.href;
    },
};
