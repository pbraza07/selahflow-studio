import CustomerReschedule from '../../components/customer-reschedule';
export const metadata={title:'Reschedule appointment | SelahFlow',robots:{index:false,follow:false},referrer:'no-referrer'};
export default async function Page({params}:{params:Promise<{slug:string}>}){
 return <CustomerReschedule slug={(await params).slug}/>;
}
