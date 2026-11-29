import pb from '@/lib/pocketbase/client'
import { withCompanyFilter, withCompany, strictCompanyFilter } from '@/lib/company'

export const getAccountsPayable = () =>
  pb.collection('accounts_payable').getFullList({
    sort: '-created',
    filter: withCompanyFilter(),
    expand: 'supplier_id,bank_account_id,category_id',
  })
export const createAccountPayable = (data: any) =>
  pb.collection('accounts_payable').create(withCompany(data))
export const updateAccountPayable = (id: string, data: any) =>
  pb.collection('accounts_payable').update(id, data)
export const deleteAccountPayable = (id: string) => pb.collection('accounts_payable').delete(id)

export const getAccountsReceivable = () =>
  pb.collection('accounts_receivable').getFullList({
    sort: '-created',
    filter: withCompanyFilter(),
    expand: 'customer_id,bank_account_id,category_id,sale_id',
  })
export const createAccountReceivable = (data: any) =>
  pb.collection('accounts_receivable').create(withCompany(data))
export const updateAccountReceivable = (id: string, data: any) =>
  pb.collection('accounts_receivable').update(id, data)
export const deleteAccountReceivable = (id: string) =>
  pb.collection('accounts_receivable').delete(id)

export const getBankAccounts = () =>
  pb.collection('bank_accounts').getFullList({ sort: '-created', filter: withCompanyFilter() })
export const createBankAccount = (data: any) =>
  pb.collection('bank_accounts').create(withCompany(data))
export const updateBankAccount = (id: string, data: any) =>
  pb.collection('bank_accounts').update(id, data)

export const getBankTransactions = () =>
  pb.collection('bank_transactions').getFullList({
    sort: '-date',
    filter: withCompanyFilter(),
    expand: 'bank_account_id,payable_id,receivable_id',
  })
export const createBankTransaction = (data: any) =>
  pb.collection('bank_transactions').create(withCompany(data))

/**
 * Categorias financeiras SEMPRE estritas por empresa: registros sem company
 * (árvores de seed órfãs) nunca entram na lista de nenhuma empresa.
 */
export const getFinancialCategories = () =>
  pb
    .collection('financial_categories')
    .getFullList({ sort: 'type,name', filter: strictCompanyFilter() })
export const createFinancialCategory = (data: any) =>
  pb.collection('financial_categories').create(withCompany(data))
export const updateFinancialCategory = (id: string, data: any) =>
  pb.collection('financial_categories').update(id, data)
export const deleteFinancialCategory = (id: string) =>
  pb.collection('financial_categories').delete(id)
