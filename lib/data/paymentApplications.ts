import 'server-only';
import { ROLE_CODES } from '@/constants/common/roles';
import { createClient } from '@/lib/supabase/server';
import type { PaymentApplicationReview, PaymentApplicationReviewItem } from '@/types/credit';

const REVIEW_STATUSES: PaymentApplicationReview['status'][] = ['submitted', 'accepted', 'rejected'];

export async function getPaymentApplicationsForReview(): Promise<PaymentApplicationReview[]> {
  const supabase = await createClient();

  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (claimsError || !userId) return [];

  const { data: appUser, error: appUserError } = await supabase
    .from('app_users')
    .select('role_id')
    .eq('id', userId)
    .eq('active', true)
    .maybeSingle();
  if (appUserError || !appUser?.role_id) return [];

  const { data: role, error: roleError } = await supabase
    .from('roles')
    .select('code')
    .eq('id', appUser.role_id)
    .maybeSingle();
  if (roleError || role?.code !== ROLE_CODES.MANAGER) return [];

  const { data: applicationRows, error: applicationsError } = await supabase
    .from('payment_applications')
    .select('id,employee_id,submitted_at,reviewed_at,status')
    .in('status', REVIEW_STATUSES)
    .order('submitted_at', { ascending: true });

  if (applicationsError) throw new Error('No fue posible cargar las solicitudes de pago.');

  const rows = applicationRows ?? [];
  if (rows.length === 0) return [];

  const applicationIds = rows.map(row => row.id);
  const employeeIds = rows.map(row => row.employee_id);

  const { data: itemRows, error: itemsError } = await supabase
    .from('payment_application_items')
    .select('id,application_id,credit_id,amount,payment_date')
    .in('application_id', applicationIds)
    .order('created_at');

  if (itemsError) throw new Error('No fue posible cargar los pagos de las solicitudes.');

  const items = itemRows ?? [];
  const creditIds = items.map(item => item.credit_id);

  const [
    { data: employeeRows, error: employeesError },
    { data: creditRows, error: creditsError },
  ] = await Promise.all([
    supabase.from('employees').select('id,name,employee_number').in('id', employeeIds),
    creditIds.length > 0
      ? supabase.from('credits').select('id,credit_number').in('id', creditIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (employeesError || creditsError) {
    throw new Error('No fue posible cargar la información de las solicitudes.');
  }

  const creditNumbers = new Map((creditRows ?? []).map(credit => [credit.id, credit.credit_number]));
  const numbers = Array.from(creditNumbers.values());

  const { data: portfolioRows, error: portfolioError } = numbers.length > 0
    ? await supabase
      .from('cartera_general')
      .select('credit_number,client_name,product_name')
      .in('credit_number', numbers)
    : { data: [], error: null };

  if (portfolioError) throw new Error('No fue posible cargar la cartera de las solicitudes.');

  const portfolioByNumber = new Map((portfolioRows ?? []).map(credit => [credit.credit_number, credit]));
  const employeesById = new Map((employeeRows ?? []).map(employee => [employee.id, employee]));
  const itemsByApplication = new Map<string, PaymentApplicationReviewItem[]>();

  for (const item of items) {
    const creditNumber = creditNumbers.get(item.credit_id) ?? '';
    const portfolio = portfolioByNumber.get(creditNumber);
    const applicationItem: PaymentApplicationReviewItem = {
      id: item.id,
      creditNumber,
      clientName: portfolio?.client_name ?? creditNumber,
      productName: portfolio?.product_name ?? 'Crédito',
      amount: Number(item.amount),
      date: item.payment_date,
    };
    const currentItems = itemsByApplication.get(item.application_id) ?? [];
    currentItems.push(applicationItem);
    itemsByApplication.set(item.application_id, currentItems);
  }

  return rows.map(row => {
    const employee = employeesById.get(row.employee_id);
    return {
      id: row.id,
      employeeName: employee?.name ?? 'Ejecutivo',
      employeeNumber: employee?.employee_number ?? '',
      submittedAt: row.submitted_at,
      reviewedAt: row.reviewed_at,
      status: row.status as PaymentApplicationReview['status'],
      items: itemsByApplication.get(row.id) ?? [],
    };
  });
}
