-- Insert sample applications
INSERT INTO public.applications (name, description, version) VALUES
  ('MeuApp Desktop', 'Aplicativo desktop para gerenciamento de tarefas e produtividade', '2.1.0'),
  ('Sistema ERP', 'Sistema integrado de gestão empresarial com módulos financeiro e estoque', '1.5.2'),
  ('App Mobile Pro', 'Aplicativo mobile para vendas e gestão de clientes', '3.0.1');

-- Insert sample licenses using the generate_license_key function
INSERT INTO public.licenses (application_id, license_key, customer_name, customer_email, expires_at, max_activations) 
SELECT 
  a.id,
  public.generate_license_key(),
  'João Silva',
  'joao@empresa.com',
  '2025-12-31',
  5
FROM public.applications a WHERE a.name = 'MeuApp Desktop';

INSERT INTO public.licenses (application_id, license_key, customer_name, customer_email, expires_at, max_activations) 
SELECT 
  a.id,
  public.generate_license_key(),
  'Maria Santos',
  'maria@startup.com',
  '2024-03-15',
  2
FROM public.applications a WHERE a.name = 'Sistema ERP';

INSERT INTO public.licenses (application_id, license_key, customer_name, customer_email, expires_at, max_activations) 
SELECT 
  a.id,
  public.generate_license_key(),
  'TechCorp Ltda',
  'admin@techcorp.com',
  '2025-06-30',
  10
FROM public.applications a WHERE a.name = 'App Mobile Pro';

INSERT INTO public.licenses (application_id, license_key, customer_name, customer_email, expires_at, max_activations) 
SELECT 
  a.id,
  public.generate_license_key(),
  'Pedro Costa',
  'pedro@freelancer.com',
  NULL,
  1
FROM public.applications a WHERE a.name = 'MeuApp Desktop';

-- Insert sample releases
INSERT INTO public.releases (application_id, version, changelog, download_url) 
SELECT 
  a.id,
  '2.1.0',
  '- Correção de bugs críticos\n- Nova interface de usuário\n- Melhorias de performance\n- Suporte para modo escuro',
  'https://releases.exemplo.com/meuapp-2.1.0.zip'
FROM public.applications a WHERE a.name = 'MeuApp Desktop';

INSERT INTO public.releases (application_id, version, changelog, download_url) 
SELECT 
  a.id,
  '1.5.2',
  '- Correção no módulo financeiro\n- Otimizações de banco de dados\n- Novos relatórios de vendas',
  'https://releases.exemplo.com/erp-1.5.2.zip'
FROM public.applications a WHERE a.name = 'Sistema ERP';

INSERT INTO public.releases (application_id, version, changelog, download_url) 
SELECT 
  a.id,
  '3.0.1',
  '- Redesign completo da interface\n- Integração com WhatsApp Business\n- Sincronização offline melhorada',
  'https://releases.exemplo.com/mobile-3.0.1.apk'
FROM public.applications a WHERE a.name = 'App Mobile Pro';