import { vi } from 'vitest';
import { defineStore } from 'pinia';
import { ref, computed, reactive, watch, onMounted, onUnmounted } from 'vue';

// Mock Nuxt global functions and auto-imports
//global.defineStore = defineStore
vi.stubGlobal('defineStore', defineStore);
vi.stubGlobal('ref', ref);
vi.stubGlobal('computed', computed);
vi.stubGlobal('reactive', reactive);
vi.stubGlobal('watch', watch);
vi.stubGlobal('onMounted', onMounted);
vi.stubGlobal('onUnmounted', onUnmounted);
vi.stubGlobal('navigateTo', vi.fn());
vi.stubGlobal('useInvalidateSeasonAccess', () => vi.fn());

// Mock Supabase composables

const useSupabaseClientMock = vi.fn(() => ({
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => Promise.resolve({ data: [], error: null })),
        })),
        order: vi.fn(() => Promise.resolve({ data: [], error: null })),
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: {}, error: null })),
        })),
      })),
      upsert: vi.fn(() => Promise.resolve({ error: null })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: {}, error: null })),
          })),
        })),
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ error: null })),
      })),
    })),
  })),
}));

vi.stubGlobal('useSupabaseClient', useSupabaseClientMock);

const useSupabaseUserMock = vi.fn(() => ({ value: { id: 'test-user-id' } }));
vi.stubGlobal('useSupabaseUser', useSupabaseUserMock);

// Mock other Nuxt composables
const useToastMock = vi.fn(() => ({
  add: vi.fn(),
}));
vi.stubGlobal('useToast', useToastMock);

// Mock helper composables
const useFormatHelpersMock = vi.fn(() => ({
  formatCurrency: vi.fn((value) => `$${value}`),
  formatDate: vi.fn((date) => date),
  formatPercent: vi.fn((value) => `${value}%`),
}));
vi.stubGlobal('useFormatHelpers', useFormatHelpersMock);

const useLayoutMock = vi.fn(() => ({
  getPrimary: { value: 'emerald' },
  getSurface: { value: null },
  isDarkTheme: { value: false },
  layoutConfig: { darkTheme: false },
  layoutState: { staticMenuDesktopInactive: false },
}));
vi.stubGlobal('useLayout', useLayoutMock);

const useDeviceMock = vi.fn(() => ({
  isMobile: ref(false),
}));
vi.stubGlobal('useDevice', useDeviceMock);

const usePaymentHelpersMock = vi.fn(() => ({
  form: { value: null },
  submitted: { value: false },
  editPayment: vi.fn(),
  hideDialog: vi.fn(),
  savePayment: vi.fn(),
  deletePayment: vi.fn(),
}));
vi.stubGlobal('usePaymentHelpers', usePaymentHelpersMock);

const useTransactionHelpersMock = vi.fn(() => ({
  form: { value: null },
  submitted: { value: false },
  editTransaction: vi.fn(),
  hideDialog: vi.fn(),
  saveTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
  setActiveTransaction: vi.fn(),
  transactionTypeBadgeSeverity: vi.fn(() => 'info'),
}));
vi.stubGlobal('useTransactionHelpers', useTransactionHelpersMock);

const useNotificationHelpersMock = vi.fn(() => ({
  addError: vi.fn(),
  addSuccess: vi.fn(),
}));
vi.stubGlobal('useNotificationHelpers', useNotificationHelpersMock);

// Mock store composables - these will be overridden in individual tests as needed
const useProfileStoreMock = vi.fn(() => ({
  currentProfile: { id: 'test-profile-id' },
  saveCurrentSeasonInProfile: vi.fn(),
}));

vi.stubGlobal('useProfileStore', useProfileStoreMock);

const useSeasonsStoreMock = vi.fn(() => ({
  currentSeason: { id: 1 },
  settingsSelectedSeason: { id: 1 },
  getSeasonName: vi.fn((season) =>
    season ? `${season.year} Season` : '2024 Season',
  ),
  allSeasons: [{ id: 1 }],
}));
vi.stubGlobal('useSeasonsStore', useSeasonsStoreMock);

const useTransactionsStoreMock = vi.fn(() => ({
  sumTransactionsByCookie: vi.fn(() => 0),
  activeTransaction: {},
  transactionDialogFormSchema: { value: [] },
  editTransactionDialogVisible: false,
  deleteTransactionDialogVisible: false,
  transactionTypeOptions: [],
  upsertTransaction: vi.fn(),
  insertNewTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
  allTransactions: [
    {
      to: 1,
      status: 'complete',
      cookies: { ABC: -4 },
    },
    {
      to: 1,
      status: 'complete',
      cookies: { ABC: 1 },
    },
    {
      to: 2,
      status: 'complete',
      cookies: { DEF: -5 },
    },
  ],
}));
vi.stubGlobal('useTransactionsStore', useTransactionsStoreMock);

const useAccountsStoreMock = vi.fn(() => ({
  activePayment: {},
  paymentDialogFormSchema: { value: [] },
  editPaymentDialogVisible: false,
  deletePaymentDialogVisible: false,
  upsertPayment: vi.fn(),
  insertNewPayment: vi.fn(),
  deletePayment: vi.fn(),
  troopBalance: { value: 0 },
  allBalances: [],
  getGirlAccountById: vi.fn(() => ({
    balance: 0,
    payments: [],
    girl: { first_name: 'Test Girl', last_name: 'Test' },
    girlPaymentsList: [],
  })),
  troopAccountSummary: {
    troopBalance: 0,
    totalPaid: 0,
    totalOwed: 0,
  },
}));
vi.stubGlobal('useAccountsStore', useAccountsStoreMock);

const useGirlsStoreMock = vi.fn(() => ({
  girlOptions: [],
  allGirls: [
    { id: 1, name: 'Test Girl', badges_earned: [], badges_received: [] },
    { id: 2, name: 'Test Girl 2', badges_earned: [], badges_received: [] },
  ],
  getGirlNameById: vi.fn((id: number) => `Test Girl ${id}`),
}));

vi.stubGlobal('useGirlsStore', useGirlsStoreMock);

const useAdultsStoreMock = vi.fn(() => ({
  allAdults: [],
  fetchAdults: vi.fn(),
  removeGirlFromAdults: vi.fn(),
}));
vi.stubGlobal('useAdultsStore', useAdultsStoreMock);

const useCookiesStoreMock = vi.fn(() => ({
  allCookies: [
    { abbreviation: 'ABC', price: 5, percent_of_sale: 20 },
    { abbreviation: 'DEF', price: 5, percent_of_sale: 80 },
  ],
  averageCookiePrice: 5,
  allCookiesWithInventoryTotals: vi.fn(() => [{ onHand: 10 }]),
  getCookieByAbbreviation: vi.fn((abbreviation) => {
    if (abbreviation === 'ABC') {
      return {
        abbreviation: 'ABC',
        price: 5,
        percent_of_sale: 20,
        is_virtual: false,
      };
    } else if (abbreviation === 'DEF') {
      return {
        abbreviation: 'DEF',
        price: 5,
        percent_of_sale: 80,
        is_virtual: true,
      };
    }
    return null;
  }),
  getPredictedCookiesFromExpectedSales: vi.fn(() => ({})),
}));
vi.stubGlobal('useCookiesStore', useCookiesStoreMock);

const useBoothsStoreMock = vi.fn(() => ({
  upcomingBoothSales: [],
  allBoothSales: [],
}));
vi.stubGlobal('useBoothsStore', useBoothsStoreMock);

const useUploadsStoreMock = vi.fn(() => ({
  allUploads: [],
  insertUpload: vi.fn(),
  deleteUpload: vi.fn(),
}));
vi.stubGlobal('useUploadsStore', useUploadsStoreMock);

const useBadgesStoreMock = vi.fn(() => ({
  allBadges: [],
  badgeOptions: [],
  fetchBadges: vi.fn(),
  insertBadge: vi.fn(),
  upsertBadge: vi.fn(),
  deleteBadge: vi.fn(),
}));
vi.stubGlobal('useBadgesStore', useBadgesStoreMock);

const useRouteMock = vi.fn(() => ({
  push: vi.fn(),
}));
vi.stubGlobal('useRoute', useRouteMock);

const useRouterMock = vi.fn(() => ({
  push: vi.fn(),
}));
vi.stubGlobal('useRouter', useRouterMock);

const useDepositsStoreMock = vi.fn(() => ({
  allDeposits: [],
  totalDeposits: 0,
  activeDeposit: null,
  depositDialogVisible: false,
  depositDialogFormSchema: { value: [] },
  setActiveDeposit: vi.fn(),
  insertDeposit: vi.fn(),
  upsertDeposit: vi.fn(),
  deleteDeposit: vi.fn(),
  insertNewDeposit: vi.fn(),
}));
vi.stubGlobal('useDepositsStore', useDepositsStoreMock);
