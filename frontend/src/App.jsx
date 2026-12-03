import {
  useState, useContext, createContext, useEffect
} from 'react';

import {
  BrowserRouter, Routes, Route, Navigate, Link
} from 'react-router-dom';

import {
  QueryClient, QueryClientProvider,
  useQuery, useQueryClient
} from '@tanstack/react-query';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const AuthContext = createContext();
const queryClient = new QueryClient();

const dinheiro = valor =>
  Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

async function api(rota, metodo = 'GET', dados) {
  const resposta = await fetch(API + rota, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' +
        (localStorage.getItem('token') || '')
    },
    body: dados ? JSON.stringify(dados) : undefined
  });

  const resultado = await resposta.json();

  if (!resposta.ok) {
    throw new Error(resultado.mensagem || 'Erro na operação');
  }

  return resultado;
}

// CONTEXTO DE AUTENTICAÇÃO

function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() =>
    JSON.parse(localStorage.getItem('usuario') || 'null')
  );

  useEffect(() => {
    document.title = usuario
      ? 'InvestFácil - ' + usuario.nome
      : 'InvestFácil - Login';
  }, [usuario]);

  function entrar(dados) {
    queryClient.clear();
    localStorage.setItem('token', dados.token);
    localStorage.setItem(
      'usuario', JSON.stringify(dados.usuario)
    );
    setUsuario(dados.usuario);
  }

  function sair() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    queryClient.clear();
    setUsuario(null);
  }

  return (
    <AuthContext.Provider value={{ usuario, entrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

// COMPONENTES REUTILIZÁVEIS

function Campo({ label, ...props }) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  );
}

function Botao({ children, ...props }) {
  return <button {...props}>{children}</button>;
}

function Indicador({ titulo, valor }) {
  return (
    <div className="painel">
      <p className="text-slate-400">{titulo}</p>
      <h2 className="text-3xl font-bold text-emerald-400 mt-2">
        {valor}
      </h2>
    </div>
  );
}

function Mensagem({ texto }) {
  return texto ? <p className="mensagem">{texto}</p> : null;
}

// LOGIN E CADASTRO

function Login({ cadastro = false }) {
  const { usuario, entrar } = useContext(AuthContext);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [loading, setLoading] = useState(false);

  if (usuario) {
    return <Navigate to={
      usuario.perfil === 'admin' ? '/admin' : '/carteiras'
    } />;
  }

  async function enviar(e) {
    e.preventDefault();
    setLoading(true);
    setMensagem('');

    try {
      if (cadastro) {
        await api('/auth/cadastro', 'POST', {
          nome, email, senha
        });

        setMensagem('Cadastro realizado! Agora faça o login.');
      } else {
        const dados = await api('/auth/login', 'POST', {
          email, senha
        });

        entrar(dados);
      }
    } catch (erro) {
      setMensagem(erro.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="painel w-full max-w-md">
        <h1 className="text-4xl font-bold text-emerald-400">
          InvestFácil
        </h1>

        <p className="text-slate-400 my-4">
          Organize seus investimentos e alcance seus objetivos.
        </p>

        <h2>{cadastro ? 'Criar conta' : 'Acessar minha conta'}</h2>

        <form onSubmit={enviar}>
          {cadastro && (
            <Campo label="Nome" value={nome}
              onChange={e => setNome(e.target.value)}
              required />
          )}

          <Campo label="E-mail" type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required />

          <Campo label="Senha" type="password"
            value={senha}
            onChange={e => setSenha(e.target.value)}
            required />

          <Botao disabled={loading}>
            {loading ? 'Aguarde...' :
              cadastro ? 'Cadastrar' : 'Entrar'}
          </Botao>
        </form>

        <Mensagem texto={mensagem} />

        <Link className="text-emerald-400"
          to={cadastro ? '/login' : '/cadastro'}>
          {cadastro ? 'Já tenho uma conta' : 'Criar uma conta'}
        </Link>
      </div>
    </div>
  );
}

// MENU E LAYOUT

function Layout({ children }) {
  const { usuario, sair } = useContext(AuthContext);

  return (
    <div>
      <header className="flex flex-wrap items-center justify-between gap-4">

        <h1 className="text-2xl font-bold text-emerald-400">
          InvestFácil
        </h1>

        <nav className="flex flex-wrap items-center gap-5">
          {usuario.perfil === 'admin' ? (
            <Link to="/admin">Painel administrativo</Link>
          ) : (
            <>
              <Link to="/carteiras">Minhas carteiras</Link>
              <Link to="/investimentos">Investimentos</Link>
              <Link to="/movimentacoes">Movimentações</Link>
            </>
          )}

          <span>{usuario.nome}</span>
          <Botao onClick={sair}>Sair</Botao>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        {children}
      </main>
    </div>
  );
}

// PROTEÇÃO DAS ROTAS

function Protegida({ perfil, children }) {
  const { usuario } = useContext(AuthContext);

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (usuario.perfil !== perfil) {
    return <Navigate to={
      usuario.perfil === 'admin' ? '/admin' : '/carteiras'
    } replace />;
  }

  return <Layout>{children}</Layout>;
}

// CARTEIRAS

function Carteiras() {
  const qc = useQueryClient();

  const [nome, setNome] = useState('');
  const [objetivo, setObjetivo] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [id, setId] = useState(null);
  const [mensagem, setMensagem] = useState('');

  const consulta = useQuery({
    queryKey: ['carteiras'],
    queryFn: () => api('/carteiras')
  });

  const carteiras = consulta.data || [];

  function limpar() {
    setNome('');
    setObjetivo('');
    setAtivo(true);
    setId(null);
  }

  async function salvar(e) {
    e.preventDefault();

    try {
      const resultado = await api(
        id ? '/carteiras/' + id : '/carteiras',
        id ? 'PUT' : 'POST',
        { nome, objetivo, ativo }
      );

      setMensagem(resultado.mensagem);
      limpar();

      qc.invalidateQueries({
        queryKey: ['carteiras']
      });
    } catch (erro) {
      setMensagem(erro.message);
    }
  }

  async function excluir(id) {
    if (!confirm('Deseja excluir esta carteira?')) return;

    try {
      const resultado = await api(
        '/carteiras/' + id, 'DELETE'
      );

      setMensagem(resultado.mensagem);

      qc.invalidateQueries({
        queryKey: ['carteiras']
      });
    } catch (erro) {
      setMensagem(erro.message);
    }
  }

  return (
    <>
      <h1>Minhas carteiras</h1>

      <p className="text-slate-400 mb-6">
        Gerencie seus objetivos financeiros.
      </p>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <Indicador titulo="Total de carteiras"
          valor={carteiras.length} />

        <Indicador titulo="Carteiras ativas"
          valor={carteiras.filter(c => c.ativo).length} />
      </div>

      <div className="painel mb-6">
        <h2>{id ? 'Editar carteira' : 'Nova carteira'}</h2>

        <form onSubmit={salvar}>
          <Campo label="Nome da carteira"
            value={nome}
            onChange={e => setNome(e.target.value)}
            required />

          <Campo label="Objetivo"
            value={objetivo}
            onChange={e => setObjetivo(e.target.value)} />

          {id && (
            <select value={String(ativo)}
              onChange={e => setAtivo(e.target.value === 'true')}>
              <option value="true">Ativa</option>
              <option value="false">Inativa</option>
            </select>
          )}

          <Botao>
            {id ? 'Salvar alterações' : 'Criar carteira'}
          </Botao>

          {id && (
            <Botao type="button" onClick={limpar}>
              Cancelar
            </Botao>
          )}
        </form>

        <Mensagem texto={mensagem} />
      </div>

      {consulta.isLoading && <p>Carregando carteiras...</p>}

      {consulta.isError &&
        <Mensagem texto={consulta.error.message} />}

      <div className="grid md:grid-cols-2 gap-4">
        {carteiras.map(c => (
          <div className="painel" key={c.id_carteira}>
            <h2>{c.nome}</h2>

            <p>{c.objetivo || 'Sem objetivo informado'}</p>

            <p className="text-emerald-400 my-3">
              {c.ativo ? 'Ativa' : 'Inativa'}
            </p>

            <div className="flex gap-3">
              <Botao onClick={() => {
                setId(c.id_carteira);
                setNome(c.nome);
                setObjetivo(c.objetivo || '');
                setAtivo(Boolean(c.ativo));
              }}>Editar</Botao>

              <Botao className="perigo"
                onClick={() => excluir(c.id_carteira)}>
                Excluir
              </Botao>
            </div>
          </div>
        ))}
      </div>

      {consulta.isSuccess && !carteiras.length &&
        <p>Nenhuma carteira cadastrada.</p>}
    </>
  );
}

// INVESTIMENTOS

function Investimentos() {
  const qc = useQueryClient();

  const inicial = {
    nome: '',
    id_carteira: '',
    id_tipo_investimento: '',
    valor_aplicado: '',
    data_aplicacao: '',
    status: 'ativo'
  };

  const [form, setForm] = useState(inicial);
  const [id, setId] = useState(null);
  const [mensagem, setMensagem] = useState('');

  const consulta = useQuery({
    queryKey: ['investimentos'],
    queryFn: () => api('/investimentos')
  });

  const carteiras = useQuery({
    queryKey: ['carteiras'],
    queryFn: () => api('/carteiras')
  });

  const tipos = useQuery({
    queryKey: ['tipos'],
    queryFn: () => api('/investimentos/tipos')
  });

  const lista = consulta.data || [];

  function alterar(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  function limpar() {
    setId(null);
    setForm(inicial);
  }

  async function salvar(e) {
    e.preventDefault();

    try {
      const resultado = await api(
        id ? '/investimentos/' + id : '/investimentos',
        id ? 'PUT' : 'POST',
        form
      );

      setMensagem(resultado.mensagem);
      limpar();

      qc.invalidateQueries({
        queryKey: ['investimentos']
      });
    } catch (erro) {
      setMensagem(erro.message);
    }
  }

  async function excluir(id) {
    if (!confirm('Deseja excluir este investimento?')) return;

    try {
      const resultado = await api(
        '/investimentos/' + id, 'DELETE'
      );

      setMensagem(resultado.mensagem);

      qc.invalidateQueries({
        queryKey: ['investimentos']
      });
    } catch (erro) {
      setMensagem(erro.message);
    }
  }

  return (
    <>
      <h1>Meus investimentos</h1>

      <div className="grid md:grid-cols-2 gap-4 my-6">

        <Indicador titulo="Total aplicado em ativos"
          valor={dinheiro(
            lista.filter(i => i.status === 'ativo')
              .reduce((soma, i) =>
                soma + Number(i.valor_aplicado), 0)
          )} />

        <Indicador titulo="Investimentos cadastrados"
          valor={lista.length} />
      </div>

      <div className="painel mb-6">
        <h2>{id ? 'Editar investimento' : 'Novo investimento'}</h2>

        <form onSubmit={salvar}>

          <Campo label="Nome" name="nome"
            value={form.nome}
            onChange={alterar} required />

          {!id && (
            <>
              <label>Carteira
                <select name="id_carteira"
                  value={form.id_carteira}
                  onChange={alterar} required>

                  <option value="">Selecione</option>

                  {(carteiras.data || []).map(c => (
                    <option key={c.id_carteira}
                      value={c.id_carteira}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </label>

              <label>Tipo de investimento
                <select name="id_tipo_investimento"
                  value={form.id_tipo_investimento}
                  onChange={alterar} required>

                  <option value="">Selecione</option>

                  {(tipos.data || []).map(t => (
                    <option key={t.id_tipo_investimento}
                      value={t.id_tipo_investimento}>
                      {t.nome}
                    </option>
                  ))}
                </select>
              </label>

              <Campo label="Data da aplicação"
                type="date" name="data_aplicacao"
                value={form.data_aplicacao}
                onChange={alterar} required />
            </>
          )}

          <Campo label="Valor aplicado (R$)"
            type="number" min="0.01" step="0.01"
            name="valor_aplicado"
            value={form.valor_aplicado}
            onChange={alterar} required />

          {id && (
            <select name="status" value={form.status}
              onChange={alterar}>
              <option value="ativo">Ativo</option>
              <option value="resgatado">Resgatado</option>
            </select>
          )}

          <Botao>
            {id ? 'Salvar alterações' : 'Cadastrar investimento'}
          </Botao>

          {id && (
            <Botao type="button" onClick={limpar}>
              Cancelar
            </Botao>
          )}
        </form>

        <Mensagem texto={mensagem} />
      </div>

      {(consulta.isLoading || carteiras.isLoading ||
        tipos.isLoading) && <p>Carregando dados...</p>}

      {[consulta, carteiras, tipos]
        .filter(q => q.isError)
        .map((q, i) => (
          <Mensagem key={i} texto={q.error.message} />
        ))}

      <div className="grid md:grid-cols-2 gap-4">
        {lista.map(i => (
          <div className="painel" key={i.id_investimento}>
            <h2>{i.nome}</h2>

            <p>{i.tipo} | {i.carteira}</p>

            <h2 className="text-emerald-400 my-3">
              {dinheiro(i.valor_aplicado)}
            </h2>

            <p className="mb-3">Status: {i.status}</p>

            <div className="flex gap-3">
              <Botao onClick={() => {
                setId(i.id_investimento);
                setForm({ ...i });
              }}>Editar</Botao>

              <Botao className="perigo"
                onClick={() => excluir(i.id_investimento)}>
                Excluir
              </Botao>
            </div>
          </div>
        ))}
      </div>

      {consulta.isSuccess && !lista.length &&
        <p>Nenhum investimento cadastrado.</p>}
    </>
  );
}

// MOVIMENTAÇÕES

function Movimentacoes() {
  const qc = useQueryClient();

  const inicial = {
    id_investimento: '',
    tipo: 'aplicacao',
    valor: '',
    data_movimentacao: ''
  };

  const [form, setForm] = useState(inicial);
  const [id, setId] = useState(null);
  const [mensagem, setMensagem] = useState('');

  const investimentos = useQuery({
    queryKey: ['investimentos'],
    queryFn: () => api('/investimentos')
  });

  const consulta = useQuery({
    queryKey: ['movimentacoes'],
    queryFn: () => api('/movimentacoes')
  });

  function alterar(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  function limpar() {
    setId(null);
    setForm(inicial);
  }

  async function salvar(e) {
    e.preventDefault();

    try {
      const dados = await api(
        id ? '/movimentacoes/' + id : '/movimentacoes',
        id ? 'PUT' : 'POST',
        form
      );

      setMensagem(dados.mensagem);
      limpar();

      qc.invalidateQueries({
        queryKey: ['movimentacoes']
      });
    } catch (erro) {
      setMensagem(erro.message);
    }
  }

  async function excluir(id) {
    if (!confirm('Excluir movimentação?')) return;

    try {
      const dados = await api(
        '/movimentacoes/' + id, 'DELETE'
      );

      setMensagem(dados.mensagem);

      qc.invalidateQueries({
        queryKey: ['movimentacoes']
      });
    } catch (erro) {
      setMensagem(erro.message);
    }
  }

  return (
    <>
      <h1>Movimentações</h1>

      <p className="text-slate-400 mb-6">
        Registre o histórico de aplicações e resgates.
      </p>

      <div className="painel mb-6">
        <h2>
          {id ? 'Editar movimentação' : 'Nova movimentação'}
        </h2>

        <form onSubmit={salvar}>

          {!id && (
            <label>Investimento
              <select name="id_investimento"
                value={form.id_investimento}
                onChange={alterar} required>

                <option value="">Selecione</option>

                {(investimentos.data || []).map(i => (
                  <option key={i.id_investimento}
                    value={i.id_investimento}>
                    {i.nome}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label>Tipo
            <select name="tipo"
              value={form.tipo}
              onChange={alterar}>

              <option value="aplicacao">Aplicação</option>
              <option value="resgate">Resgate</option>
            </select>
          </label>

          <Campo label="Valor (R$)"
            name="valor" type="number"
            min="0.01" step="0.01"
            value={form.valor}
            onChange={alterar} required />

          <Campo label="Data"
            name="data_movimentacao" type="date"
            value={form.data_movimentacao}
            onChange={alterar} required />

          <Botao>
            {id ? 'Salvar alterações' : 'Registrar movimentação'}
          </Botao>

          {id && (
            <Botao type="button" onClick={limpar}>
              Cancelar
            </Botao>
          )}
        </form>

        <Mensagem texto={mensagem} />
      </div>

      {(consulta.isLoading || investimentos.isLoading) &&
        <p>Carregando dados...</p>}

      {consulta.isError &&
        <Mensagem texto={consulta.error.message} />}

      {investimentos.isError &&
        <Mensagem texto={investimentos.error.message} />}

      <div className="grid md:grid-cols-2 gap-4">
        {(consulta.data || []).map(m => (
          <div className="painel"
            key={m.id_movimentacao_investimento}>

            <h2>{m.investimento}</h2>

            <p>
              {m.tipo === 'aplicacao' ? 'Aplicação' : 'Resgate'}
            </p>

            <h2 className="text-emerald-400 my-3">
              {dinheiro(m.valor)}
            </h2>

            <p className="mb-3">
              {String(m.data_movimentacao).slice(0, 10)}
            </p>

            <div className="flex gap-3">

              <Botao onClick={() => {
                setId(m.id_movimentacao_investimento);
                setForm({
                  id_investimento: m.id_investimento,
                  tipo: m.tipo,
                  valor: m.valor,
                  data_movimentacao:
                    String(m.data_movimentacao).slice(0, 10)
                });
              }}>Editar</Botao>

              <Botao className="perigo"
                onClick={() =>
                  excluir(m.id_movimentacao_investimento)}>
                Excluir
              </Botao>
            </div>
          </div>
        ))}
      </div>

      {consulta.isSuccess && !consulta.data.length &&
        <p>Nenhuma movimentação registrada.</p>}
    </>
  );
}

// PAINEL ADMINISTRATIVO

function Admin() {
  const consulta = useQuery({
    queryKey: ['admin'],
    queryFn: () => api('/admin/indicadores')
  });

  const dados = consulta.data || {};

  return (
    <>
      <h1>Painel administrativo</h1>

      <p className="text-slate-400 mb-6">
        Indicadores gerais da plataforma.
      </p>

      {consulta.isLoading &&
        <p>Carregando indicadores...</p>}

      {consulta.isError &&
        <Mensagem texto={consulta.error.message} />}

      {consulta.isSuccess && (
        <div className="grid md:grid-cols-2 gap-5">

          <Indicador titulo="Usuários cadastrados"
            valor={dados.usuarios} />

          <Indicador titulo="Total de carteiras"
            valor={dados.carteiras} />

          <Indicador titulo="Total de investimentos"
            valor={dados.investimentos} />

          <Indicador titulo="Patrimônio aplicado em ativos"
            valor={dinheiro(dados.total)} />
        </div>
      )}
    </>
  );
}

// ROTAS DO APLICATIVO

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>

            <Route path="/login"
              element={<Login key="login" />} />

            <Route path="/cadastro"
              element={<Login key="cadastro" cadastro />} />

            <Route path="/carteiras" element={
              <Protegida perfil="usuario">
                <Carteiras />
              </Protegida>
            } />

            <Route path="/investimentos" element={
              <Protegida perfil="usuario">
                <Investimentos />
              </Protegida>
            } />

            <Route path="/movimentacoes" element={
              <Protegida perfil="usuario">
                <Movimentacoes />
              </Protegida>
            } />

            <Route path="/admin" element={
              <Protegida perfil="admin">
                <Admin />
              </Protegida>
            } />

            <Route path="*"
              element={<Navigate to="/login" replace />} />

          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}