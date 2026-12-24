import type { PaymentApplication } from '@/types/credit';

const DATABASE_NAME = 'micredito-local';
const DATABASE_VERSION = 1;
const STORE_NAME = 'payment-applications';

interface PaymentApplicationRecord {
  employeeId: string;
  application: PaymentApplication;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'employeeId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadLocalPaymentApplication(employeeId: string): Promise<PaymentApplication | null> {
  const database = await openDatabase();
  if (!database) return null;

  return new Promise((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, 'readonly')
      .objectStore(STORE_NAME)
      .get(employeeId);

    request.onsuccess = () => {
      const record = request.result as PaymentApplicationRecord | undefined;
      resolve(record?.application ?? null);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalPaymentApplication(
  employeeId: string,
  application: PaymentApplication,
): Promise<void> {
  const database = await openDatabase();
  if (!database) return;

  await new Promise<void>((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, 'readwrite')
      .objectStore(STORE_NAME)
      .put({ employeeId, application } satisfies PaymentApplicationRecord);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function removeLocalPaymentApplication(employeeId: string): Promise<void> {
  const database = await openDatabase();
  if (!database) return;

  await new Promise<void>((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, 'readwrite')
      .objectStore(STORE_NAME)
      .delete(employeeId);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
