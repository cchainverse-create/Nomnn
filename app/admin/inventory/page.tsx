import { redirect } from 'next/navigation'

/** The store does not track stock; old links lead to the book list. */
export default function Inventory() { redirect('/admin/books') }
