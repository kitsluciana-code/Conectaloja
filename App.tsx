import React, { useState, useMemo, useEffect, useRef } from 'react';
import { User, UserRole, Product, Store, Location, Rating, Sale, SubscriptionPlan } from './types';
import { mockUsers, mockStores, mockProducts, mockRatings, mockSales } from './data/mock';
import { useGeolocation } from './hooks/useGeolocation';
import { MapPinIcon, SearchIcon, StarIcon, XIcon, MessageCircleIcon, PhoneIcon, CameraIcon, MicrophoneIcon, MicrophoneOffIcon, QrCodeIcon, SendIcon, AlertTriangleIcon, PowerIcon, GiftIcon, CheckCircleIcon, ShoppingCartIcon, DollarSignIcon } from './components/Icons';

// --- Helper Functions ---

const haversineDistance = (coords1: Location, coords2: Location): number => {
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371; // Earth radius in km

    const dLat = toRad(coords2.latitude - coords1.latitude);
    const dLon = toRad(coords2.longitude - coords1.longitude);
    const lat1 = toRad(coords1.latitude);
    const lat2 = toRad(coords2.latitude);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
};

const LOW_STOCK_THRESHOLD = 5;

// --- Main App Component ---

export default function App() {
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [ratings, setRatings] = useState<Rating[]>(mockRatings);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [activeCall, setActiveCall] = useState<{ participants: User[] } | null>(null);
  const [activeChat, setActiveChat] = useState<{ customer: User; consultant: User; store: Store; product?: Product } | null>(null);
  const [qrCodeModalStore, setQrCodeModalStore] = useState<Store | null>(null);
  const [ratingModal, setRatingModal] = useState<{ consultant: User } | null>(null);
  const [referralModal, setReferralModal] = useState<boolean>(false);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setShowLoginModal(false);
  };
  
  const handleLogout = () => {
    setCurrentUser(null);
    setActiveCall(null);
    setActiveChat(null);
  };

  const handleStartCall = () => {
    const availableConsultant = users.find(u => u.role === UserRole.Consultant && u.isOnline);
    if (currentUser && currentUser.role !== UserRole.Guest && availableConsultant) {
        setActiveCall({ participants: [currentUser, availableConsultant] });
    } else if (!currentUser || currentUser.role === UserRole.Guest) {
        setShowLoginModal(true);
    } else {
        alert("Nenhum consultor online no momento. Tente novamente mais tarde.");
    }
  };
  
  const handleStartChat = (productOrStore: Product | Store) => {
    const availableConsultant = users.find(u => u.role === UserRole.Consultant && u.isOnline);
    
    if (!currentUser || currentUser.role === UserRole.Guest) {
        setShowLoginModal(true);
        return;
    }
    
    if (!availableConsultant) {
        alert("Nenhum consultor online no momento. Tente novamente mais tarde.");
        return;
    }

    const store = 'ownerId' in productOrStore ? productOrStore : mockStores.find(s => s.id === productOrStore.storeId);
    const product = 'price' in productOrStore ? productOrStore : undefined;

    if (store) {
        setActiveChat({ customer: currentUser, consultant: availableConsultant, store, product });
    } else {
        alert("Não foi possível encontrar a loja associada.");
    }
  };

  const handleEndCall = () => {
    const consultant = activeCall?.participants.find(p => p.role === UserRole.Consultant);
    if (consultant) setRatingModal({ consultant });
    setActiveCall(null);
  };
  const handleEndChat = () => {
    const consultant = activeChat?.consultant;
    if (consultant) setRatingModal({ consultant });
    setActiveChat(null);
  };
  const handleGenerateQrCode = (store: Store) => setQrCodeModalStore(store);
  const handleCloseQrCodeModal = () => setQrCodeModalStore(null);
  const handleConsultantStatusToggle = (userId: string) => {
    setUsers(currentUsers =>
        currentUsers.map(user =>
            user.id === userId ? { ...user, isOnline: !user.isOnline } : user
        )
    );
  };

  const handleSubmitRating = (consultantId: string, score: number, comment?: string) => {
    if (currentUser) {
        const newRating: Rating = {
            id: `rating-${Date.now()}`,
            consultantId,
            customerId: currentUser.id,
            score,
            comment
        };
        setRatings(prev => [...prev, newRating]);
    }
    setRatingModal(null);
  };
  
  // Effect to simulate scanning a QR code via URL parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const storeId = urlParams.get('store_id');
    if (storeId) {
        const storeFromQr = mockStores.find(s => s.id === storeId);
        if (storeFromQr) {
            const customer = currentUser || users.find(u => u.role === UserRole.Customer) || users[0];
            if (!currentUser) setCurrentUser(customer);
            handleStartChat(storeFromQr);
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }
  }, [currentUser, users]);


  const renderContent = () => {
    const userForView = currentUser ? users.find(u => u.id === currentUser.id) : null;
    if (!userForView || userForView.role === UserRole.Guest || userForView.role === UserRole.Customer) {
      return <HomeScreen onStartCall={handleStartCall} onStartChat={handleStartChat} users={users}/>;
    }
    if (userForView.role === UserRole.StoreOwner) {
      return <StoreOwnerDashboard user={userForView} onGenerateQrCode={handleGenerateQrCode}/>;
    }
    if (userForView.role === UserRole.Consultant) {
      return <ConsultantDashboard user={userForView} onStatusToggle={handleConsultantStatusToggle} ratings={ratings} />;
    }
    return null;
  };
  
  return (
    <div className="bg-transparent min-h-screen font-sans">
      <Header 
        currentUser={currentUser} 
        onLoginClick={() => setShowLoginModal(true)} 
        onLogoutClick={handleLogout}
        onReferralClick={() => setReferralModal(true)}
      />
      <main>
        {renderContent()}
      </main>
      {showLoginModal && <LoginModal onClose={() => setShowLoginModal(false)} onLogin={handleLogin} users={users} />}
      {activeCall && <VoiceCallModal participants={activeCall.participants} onClose={handleEndCall} />}
      {activeChat && <ChatModal {...activeChat} onClose={handleEndChat} />}
      {qrCodeModalStore && <QRCodeModal store={qrCodeModalStore} onClose={handleCloseQrCodeModal} />}
      {ratingModal && <RatingModal consultant={ratingModal.consultant} onClose={() => setRatingModal(null)} onSubmit={handleSubmitRating} />}
      {referralModal && currentUser && <ReferralModal user={currentUser} onClose={() => setReferralModal(false)} />}
    </div>
  );
}

// --- Components ---

interface HeaderProps {
    currentUser: User | null;
    onLoginClick: () => void;
    onLogoutClick: () => void;
    onReferralClick: () => void;
}
const Header: React.FC<HeaderProps> = ({ currentUser, onLoginClick, onLogoutClick, onReferralClick }) => (
    <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
                <div className="flex-shrink-0">
                    <h1 className="text-2xl font-bold text-indigo-600">Connecta Loja</h1>
                </div>
                <div className="flex items-center space-x-4">
                    {currentUser && currentUser.role === UserRole.Customer && (
                        <button onClick={onReferralClick} className="flex items-center px-3 py-2 text-sm font-medium text-white bg-orange-500 border border-transparent rounded-lg shadow-sm hover:bg-orange-600">
                           <GiftIcon className="w-4 h-4 mr-2" />
                           Indique e Ganhe
                        </button>
                    )}
                    {currentUser && currentUser.role !== UserRole.Guest ? (
                        <>
                            <img className="h-10 w-10 rounded-full" src={currentUser.avatarUrl} alt={currentUser.name} />
                            <span className="hidden sm:block text-gray-700 font-medium">{currentUser.name}</span>
                            <button onClick={onLogoutClick} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                                Sair
                            </button>
                        </>
                    ) : (
                        <button onClick={onLoginClick} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                            Entrar / Cadastrar
                        </button>
                    )}
                </div>
            </div>
        </div>
    </header>
);

interface LoginModalProps {
    onClose: () => void;
    onLogin: (user: User) => void;
    users: User[];
}
const LoginModal: React.FC<LoginModalProps> = ({ onClose, onLogin, users }) => (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl w-full max-w-md">
            <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-800">Acessar como:</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                       <XIcon />
                    </button>
                </div>
                <div className="space-y-4">
                    {users.map(user => (
                        <button
                            key={user.id}
                            onClick={() => onLogin(user)}
                            className="w-full flex items-center p-4 bg-white/70 hover:bg-white/100 rounded-xl transition-colors duration-200"
                        >
                            <img src={user.avatarUrl} alt={user.name} className="w-12 h-12 rounded-full mr-4" />
                            <div className="text-left">
                                <p className="font-semibold text-gray-900">{user.name}</p>
                                <p className="text-sm text-indigo-600 font-medium capitalize">{user.role.toLowerCase().replace('_', ' ')}</p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    </div>
);


interface ProductCardProps {
    product: Product;
    onStartCall: () => void;
    onStartChat: (product: Product) => void;
}
const ProductCard: React.FC<ProductCardProps> = ({ product, onStartCall, onStartChat }) => {
    return (
        <div className="bg-white/70 backdrop-blur-md rounded-2xl shadow-lg overflow-hidden transform hover:-translate-y-1 transition-transform duration-300">
            <img src={product.imageUrl} alt={product.name} className="w-full h-48 object-cover"/>
            <div className="p-4">
                <h3 className="font-semibold text-lg text-gray-800">{product.name}</h3>
                <p className="text-gray-600 text-sm">{product.category}</p>
                <div className="flex justify-between items-center mt-4">
                    <span className="text-xl font-bold text-indigo-600">R$ {product.price.toFixed(2)}</span>
                    <div className="flex space-x-2">
                        <button onClick={() => onStartChat(product)} className="p-2 rounded-full bg-indigo-100 text-indigo-600 hover:bg-indigo-200 transition">
                           <MessageCircleIcon className="w-5 h-5"/>
                        </button>
                         <button onClick={onStartCall} className="p-2 rounded-full bg-green-100 text-green-600 hover:bg-green-200 transition">
                           <PhoneIcon className="w-5 h-5"/>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

interface StoreOwnerDashboardProps {
    user: User;
    onGenerateQrCode: (store: Store) => void;
}
const StoreOwnerDashboard: React.FC<StoreOwnerDashboardProps> = ({ user, onGenerateQrCode }) => {
    const myStores = useMemo(() => mockStores.filter(s => s.ownerId === user.id), [user.id]);
    const myStoreIds = useMemo(() => myStores.map(s => s.id), [myStores]);
    const myProducts = useMemo(() => mockProducts.filter(p => myStoreIds.includes(p.storeId)), [myStoreIds]);
    const mySales = useMemo(() => mockSales.filter(s => myStoreIds.includes(s.storeId)).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [myStoreIds]);
    
    const lowStockProducts = useMemo(() => myProducts.filter(p => p.stock <= LOW_STOCK_THRESHOLD), [myProducts]);
    
    const totalRevenue = useMemo(() => mySales.reduce((acc, sale) => acc + sale.totalValue, 0), [mySales]);
    const totalSales = useMemo(() => mySales.length, [mySales]);

    const handleExport = () => {
        const headers = ["ID", "Nome", "Categoria", "Preço", "Estoque"];
        const csvContent = [
            headers.join(','),
            ...myProducts.map(p => [p.id, p.name, p.category, p.price.toFixed(2), p.stock].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.href) {
            URL.revokeObjectURL(link.href);
        }
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.setAttribute('download', `produtos_export_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-3xl font-bold text-white/90 mb-6">Dashboard do Lojista</h2>
            
            {lowStockProducts.length > 0 && (
                <div className="bg-orange-400/20 backdrop-blur-md p-4 mb-8 rounded-2xl shadow-lg">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <AlertTriangleIcon className="h-5 w-5 text-orange-800" />
                        </div>
                        <div className="ml-3">
                            <p className="text-sm font-bold text-orange-900">Alerta de Estoque Baixo</p>
                            <div className="mt-2 text-sm text-orange-800">
                                <p>Os seguintes produtos estão com estoque baixo:</p>
                                <ul className="list-disc list-inside mt-1 space-y-1">
                                    {lowStockProducts.map(p => (
                                        <li key={p.id}>
                                            <span className="font-semibold">{p.name}</span> - Apenas {p.stock} unidades restantes.
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Subscription Plan Card */}
                <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-lg col-span-1 md:col-span-1">
                    <h3 className="text-xl font-semibold mb-4 text-gray-800">Planos e Assinatura</h3>
                    <div className="space-y-4">
                        {[SubscriptionPlan.Basic, SubscriptionPlan.Professional, SubscriptionPlan.Enterprise].map(plan => (
                             <div key={plan} className={`p-4 rounded-lg border-2 ${user.subscriptionPlan === plan ? 'border-indigo-500 bg-indigo-50/50' : 'border-white/40'}`}>
                                <div className="flex justify-between items-center">
                                    <h4 className="font-bold text-lg text-gray-900">{plan}</h4>
                                    {user.subscriptionPlan === plan && (
                                        <span className="text-xs font-bold bg-indigo-500 text-white px-2 py-1 rounded-full">Plano Atual</span>
                                    )}
                                </div>
                                <ul className="text-sm text-gray-700 mt-2 list-disc list-inside space-y-1">
                                    <li>Funcionalidade A</li>
                                    <li>Funcionalidade B</li>
                                    {plan !== SubscriptionPlan.Basic && <li>Funcionalidade C</li>}
                                </ul>
                                {user.subscriptionPlan !== plan && (
                                    <button className="mt-4 w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
                                        {user.subscriptionPlan && Object.values(SubscriptionPlan).indexOf(plan) > Object.values(SubscriptionPlan).indexOf(user.subscriptionPlan) ? 'Upgrade' : 'Mudar Plano'}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* My Stores Card */}
                <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-lg col-span-1 md:col-span-2">
                    <h3 className="text-xl font-semibold mb-4 text-gray-800">Minhas Lojas</h3>
                    <div className="space-y-4">
                        {myStores.map(store => (
                            <div key={store.id} className="flex items-center justify-between p-4 border border-white/30 rounded-lg">
                                <div className="flex items-center">
                                    <img src={store.imageUrl} alt={store.name} className="w-16 h-16 object-cover rounded-md mr-4"/>
                                    <div>
                                        <p className="font-bold text-lg text-gray-900">{store.name}</p>
                                        <p className="text-sm text-gray-600">ID: {store.id}</p>
                                    </div>
                                </div>
                                <button onClick={() => onGenerateQrCode(store)} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-gray-800 border border-transparent rounded-lg shadow-sm hover:bg-gray-900">
                                    <QrCodeIcon className="w-5 h-5 mr-2"/>
                                    Gerar QR Code
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-lg mb-8">
                <h3 className="text-xl font-semibold mb-4 text-gray-800">Meus Produtos</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="bg-white/80 p-4 rounded-xl flex items-center">
                        <div className="p-3 rounded-full bg-blue-100 mr-4">
                            <ShoppingCartIcon className="w-6 h-6 text-blue-600"/>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Total de Vendas</p>
                            <p className="text-2xl font-bold text-gray-900">{totalSales}</p>
                        </div>
                    </div>
                     <div className="bg-white/80 p-4 rounded-xl flex items-center">
                        <div className="p-3 rounded-full bg-green-100 mr-4">
                            <DollarSignIcon className="w-6 h-6 text-green-600"/>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600">Receita Total</p>
                            <p className="text-2xl font-bold text-gray-900">R$ {totalRevenue.toFixed(2)}</p>
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {myProducts.map(product => {
                       const isLowStock = product.stock <= LOW_STOCK_THRESHOLD;
                       return (
                           <div key={product.id} className={`bg-white/80 p-4 rounded-xl relative ${isLowStock ? 'ring-2 ring-red-500 shadow-md' : 'border border-gray-200'}`}>
                               {isLowStock && (
                                   <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">Estoque Baixo</span>
                               )}
                               <img src={product.imageUrl} alt={product.name} className="w-full h-32 object-cover rounded-md mb-2"/>
                               <p className="font-bold text-gray-900">{product.name}</p>
                               <p className="text-gray-700">Preço: R$ {product.price.toFixed(2)}</p>
                               <p className={`text-gray-700 ${isLowStock ? 'font-bold text-red-600' : ''}`}>Estoque: {product.stock}</p>
                           </div>
                       );
                    })}
                </div>
                <div className="mt-6 text-right">
                    <button onClick={handleExport} className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-lg shadow-sm hover:bg-green-700">
                        Exportar Produtos (Excel)
                    </button>
                </div>
            </div>
             <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-lg">
                <h3 className="text-xl font-semibold mb-4 text-gray-800">Histórico de Vendas</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50/50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Produto</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantidade</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valor Total</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white/80 divide-y divide-gray-200">
                            {mySales.map(sale => {
                                const product = mockProducts.find(p => p.id === sale.productId);
                                return (
                                    <tr key={sale.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(sale.date).toLocaleString()}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product?.name || 'Produto não encontrado'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{sale.quantity}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">R$ {sale.totalValue.toFixed(2)}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};


interface ConsultantDashboardProps {
    user: User;
    onStatusToggle: (userId: string) => void;
    ratings: Rating[];
}
const ConsultantDashboard: React.FC<ConsultantDashboardProps> = ({ user, onStatusToggle, ratings }) => {
    const isOnline = user.isOnline ?? false;
    const myRatings = useMemo(() => ratings.filter(r => r.consultantId === user.id), [ratings, user.id]);
    const averageRating = useMemo(() => {
        if (myRatings.length === 0) return 0;
        const total = myRatings.reduce((acc, r) => acc + r.score, 0);
        return total / myRatings.length;
    }, [myRatings]);
    
    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-3xl font-bold text-white/90 mb-6">Dashboard do Consultor</h2>
            <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-lg mb-8">
                <h3 className="text-xl font-semibold mb-4 text-gray-800">Meu Status</h3>
                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                        <span className={`h-3 w-3 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                        <span className={`font-semibold ${isOnline ? 'text-green-800' : 'text-gray-700'}`}>
                           {isOnline ? 'Online' : 'Offline'}
                        </span>
                    </div>
                    <button
                        onClick={() => onStatusToggle(user.id)}
                        className={`flex items-center px-4 py-2 text-sm font-medium text-white border border-transparent rounded-lg shadow-sm ${
                            isOnline ? 'bg-gray-600 hover:bg-gray-700' : 'bg-green-600 hover:bg-green-700'
                        }`}
                    >
                        <PowerIcon className="w-5 h-5 mr-2"/>
                        {isOnline ? 'Ficar Offline' : 'Ficar Online'}
                    </button>
                </div>
            </div>

            <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-lg">
                <h3 className="text-xl font-semibold mb-4 text-gray-800">Minhas Avaliações</h3>
                 <div className="flex items-center space-x-2">
                     <p className="font-bold text-lg text-gray-800">{averageRating.toFixed(1)}</p>
                     <div className="flex text-yellow-400">
                        {[1,2,3,4,5].map(i => <StarIcon key={i} filled={i <= averageRating} />)}
                     </div>
                     <p className="text-sm text-gray-600">({myRatings.length} avaliações)</p>
                 </div>
                 <div className="mt-4 space-y-2 max-h-60 overflow-y-auto">
                    {myRatings.map(r => (
                        <div key={r.id} className="p-3 bg-white/60 rounded-lg">
                            <div className="flex text-yellow-400 mb-1">
                                {[1,2,3,4,5].map(i => <StarIcon key={i} className="w-4 h-4" filled={i <= r.score} />)}
                            </div>
                            {r.comment && <p className="text-sm text-gray-700 italic">"{r.comment}"</p>}
                        </div>
                    ))}
                 </div>
            </div>
        </div>
    );
};


const HomeScreen: React.FC<{ 
    onStartCall: () => void; 
    onStartChat: (product: Product) => void;
    users: User[];
}> = ({ onStartCall, onStartChat, users }) => {
    const { data: location, loading, error } = useGeolocation();
    const [searchTerm, setSearchTerm] = useState('');
    const [priceRange, setPriceRange] = useState<number>(5000);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    
    const [isImageSearching, setIsImageSearching] = useState(false);
    const [imageSearchFile, setImageSearchFile] = useState<string | null>(null);
    const [imageSearchResultIds, setImageSearchResultIds] = useState<string[] | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const onlineConsultantsCount = useMemo(() => {
        return users.filter(u => u.role === UserRole.Consultant && u.isOnline).length;
    }, [users]);


    const nearbyStores = useMemo(() => {
        if (!location) return [];
        return mockStores.filter(store => haversineDistance(location, store.location) <= 5);
    }, [location]);

    const filteredProducts = useMemo(() => {
        const storeIds = nearbyStores.map(s => s.id);
        let products = mockProducts.filter(p => storeIds.includes(p.storeId));

        if (imageSearchResultIds) {
            products = products.filter(p => imageSearchResultIds.includes(p.id));
        }

        return products
            .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .filter(p => p.price <= priceRange)
            .filter(p => selectedCategory === 'all' || p.category === selectedCategory);
    }, [nearbyStores, searchTerm, priceRange, selectedCategory, imageSearchResultIds]);

    const categories = useMemo(() => ['all', ...new Set(mockProducts.map(p => p.category))], []);
    
    const handleImageSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const base64Image = e.target?.result as string;
            setImageSearchFile(base64Image);
            setIsImageSearching(true);
            setImageSearchResultIds(null); 
            setSearchTerm('');
            setSelectedCategory('all');

            setTimeout(() => {
                const similarProductIds = mockProducts
                    .filter(p => p.category === 'Vestuário' || p.category === 'Calçados')
                    .map(p => p.id);
                
                setImageSearchResultIds(similarProductIds);
                setIsImageSearching(false);
            }, 2500);
        };
        reader.readAsDataURL(file);
    };

    const handleClearImageSearch = () => {
        setImageSearchFile(null);
        setImageSearchResultIds(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="bg-white/60 backdrop-blur-md p-6 rounded-2xl shadow-lg mb-8 sticky top-20 z-30">
                <div className="flex justify-end mb-4">
                    <div className="flex items-center space-x-2 bg-white/80 text-gray-800 text-sm font-medium px-3 py-1 rounded-full shadow">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <span>Consultores Online: {onlineConsultantsCount}</span>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="md:col-span-2">
                        <label htmlFor="search" className="block text-sm font-medium text-gray-800">O que você procura?</label>
                        <div className="mt-1 flex items-center space-x-2">
                             <div className="relative rounded-lg shadow-sm flex-grow">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <SearchIcon className="h-5 w-5 text-gray-400" />
                                </div>
                                <input type="text" id="search" className="bg-white/80 focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-lg" placeholder="Smartphone, Tênis..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} disabled={isImageSearching} />
                            </div>
                            <input type="file" ref={fileInputRef} onChange={handleImageSearch} style={{ display: 'none' }} accept="image/*" />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isImageSearching}
                                className="p-2 bg-white/80 rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                aria-label="Buscar por imagem"
                            >
                                <CameraIcon className="h-5 w-5 text-gray-600" />
                            </button>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="category" className="block text-sm font-medium text-gray-800">Categoria</label>
                        <select id="category" className="mt-1 block w-full bg-white/80 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} disabled={isImageSearching}>
                            {categories.map(cat => <option key={cat} value={cat}>{cat === 'all' ? 'Todas' : cat}</option>)}
                        </select>
                    </div>
                     <div>
                        <label htmlFor="price" className="block text-sm font-medium text-gray-800">Preço até R$ {priceRange}</label>
                        <input type="range" id="price" min="50" max="15000" step="50" value={priceRange} onChange={e => setPriceRange(Number(e.target.value))} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" disabled={isImageSearching}/>
                    </div>
                </div>
                {isImageSearching && (
                    <div className="mt-4 flex items-center justify-center space-x-2 text-gray-800">
                        <div className="w-5 h-5 border-2 border-t-indigo-600 border-gray-200 rounded-full animate-spin"></div>
                        <span>Analisando imagem...</span>
                    </div>
                )}
                {imageSearchFile && !isImageSearching && (
                    <div className="mt-4 flex items-center space-x-2 bg-indigo-50 p-2 rounded-lg">
                        <span className="font-medium text-sm text-gray-700">Busca por imagem:</span>
                        <img src={imageSearchFile} alt="Imagem enviada" className="w-10 h-10 rounded-md object-cover"/>
                        <button onClick={handleClearImageSearch} className="p-1 rounded-full hover:bg-red-100 transition-colors">
                            <XIcon className="w-5 h-5 text-red-500"/>
                        </button>
                    </div>
                )}
            </div>

            {loading && <p className="text-center text-white/90">Obtendo sua localização...</p>}
            {error && <p className="text-center text-red-300">Erro ao obter localização: {error.message}. Mostrando todas as lojas.</p>}
            
            <div>
                 <h2 className="text-2xl font-bold text-white/90 mb-6">{imageSearchResultIds ? 'Produtos similares encontrados' : 'Produtos perto de você'}</h2>
                 {filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {filteredProducts.map(product => <ProductCard key={product.id} product={product} onStartCall={onStartCall} onStartChat={onStartChat} />)}
                    </div>
                 ) : (
                    <div className="text-center py-10 bg-white/60 backdrop-blur-md rounded-2xl">
                        <p className="text-gray-800">Nenhum produto encontrado com os filtros selecionados.</p>
                        {imageSearchResultIds ? (
                            <p className="text-sm text-gray-600">Tente ajustar os filtros ou <button onClick={handleClearImageSearch} className="text-indigo-600 hover:underline">remover a busca por imagem</button>.</p>
                        ) : (
                           <p className="text-sm text-gray-600">Tente ajustar sua busca.</p>
                        )}
                    </div>
                 )}
            </div>
             <div className="mt-12">
                <h2 className="text-2xl font-bold text-white/90 mb-6">Lojas Próximas ({nearbyStores.length})</h2>
                {nearbyStores.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {nearbyStores.map(store => (
                            <div key={store.id} className="bg-white/70 backdrop-blur-md rounded-2xl shadow-lg overflow-hidden">
                                <img src={store.imageUrl} alt={store.name} className="w-full h-40 object-cover"/>
                                <div className="p-4">
                                    <h3 className="font-semibold text-lg text-gray-800">{store.name}</h3>
                                    {location && (
                                        <div className="flex items-center text-sm text-gray-600 mt-1">
                                            <MapPinIcon className="w-4 h-4 mr-1"/>
                                            Aprox. {haversineDistance(location, store.location).toFixed(1)} km
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ): (
                     <div className="text-center py-10 bg-white/60 backdrop-blur-md rounded-2xl">
                        <p className="text-gray-800">Nenhuma loja parceira encontrada em um raio de 5km.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

interface VoiceCallModalProps {
    participants: User[];
    onClose: () => void;
}

const VoiceCallModal: React.FC<VoiceCallModalProps> = ({ participants, onClose }) => {
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
    const [isMuted, setIsMuted] = useState(false);
    const [duration, setDuration] = useState(0);
    const audioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationFrameRef = useRef<number>();

    useEffect(() => {
        let timer: number;
        const setupAudio = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                streamRef.current = stream;
                const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
                audioContextRef.current = audioContext;
                const source = audioContext.createMediaStreamSource(stream);
                const analyser = audioContext.createAnalyser();
                analyser.fftSize = 256;
                source.connect(analyser);

                const canvas = canvasRef.current;
                const canvasCtx = canvas?.getContext('2d');
                if (canvas && canvasCtx) {
                    const bufferLength = analyser.frequencyBinCount;
                    const dataArray = new Uint8Array(bufferLength);
                    const draw = () => {
                        animationFrameRef.current = requestAnimationFrame(draw);
                        analyser.getByteFrequencyData(dataArray);
                        canvasCtx.fillStyle = 'rgb(255 255 255 / 0.9)';
                        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
                        const barWidth = (canvas.width / bufferLength) * 2.5;
                        let x = 0;
                        for(let i = 0; i < bufferLength; i++) {
                            const barHeight = dataArray[i] / 2;
                            canvasCtx.fillStyle = `rgb(99 102 241)`;
                            canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
                            x += barWidth + 1;
                        }
                    };
                    draw();
                }

                setStatus('connected');
                timer = window.setInterval(() => setDuration(d => d + 1), 1000);
            } catch (err) {
                console.error("Error accessing microphone:", err);
                setStatus('error');
            }
        };
        const connectTimeout = setTimeout(setupAudio, 1500);

        return () => {
            clearTimeout(connectTimeout);
            clearInterval(timer);
            streamRef.current?.getTracks().forEach(track => track.stop());
            audioContextRef.current?.close();
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, []);

    const handleMuteToggle = () => {
        if (streamRef.current) {
            streamRef.current.getAudioTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsMuted(m => !m);
        }
    };

    const formatDuration = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl w-full max-w-sm text-center p-8">
                <div className="flex justify-center items-center space-x-4 mb-4">
                     {participants.map(p => (
                         <div key={p.id} className="flex flex-col items-center">
                            <img src={p.avatarUrl} alt={p.name} className="w-20 h-20 rounded-full ring-4 ring-indigo-300"/>
                            <p className="mt-2 font-semibold text-gray-800">{p.name}</p>
                            <p className="text-sm text-gray-500 capitalize">{p.role.toLowerCase().replace('_', ' ')}</p>
                         </div>
                     ))}
                </div>
                <div className="my-6">
                    {status === 'connecting' && <p className="text-lg text-gray-600 animate-pulse">Conectando...</p>}
                    {status === 'error' && <p className="text-lg text-red-600">Falha ao acessar microfone.</p>}
                    {status === 'connected' && <p className="text-2xl font-mono text-gray-800">{formatDuration(duration)}</p>}
                </div>
                <canvas ref={canvasRef} width="300" height="50" className={`w-full h-[50px] transition-opacity duration-300 ${status === 'connected' ? 'opacity-100' : 'opacity-0'}`}></canvas>
                <div className="flex justify-center items-center space-x-6 mt-8">
                    <button onClick={handleMuteToggle} disabled={status !== 'connected'} className="p-4 rounded-full bg-gray-200 hover:bg-gray-300 disabled:opacity-50 transition" aria-label={isMuted ? "Unmute" : "Mute"}>
                        {isMuted ? <MicrophoneOffIcon className="w-6 h-6 text-gray-800" /> : <MicrophoneIcon className="w-6 h-6 text-gray-800" />}
                    </button>
                    <button onClick={onClose} className="p-5 rounded-full bg-red-500 hover:bg-red-600 transition" aria-label="End call">
                        <PhoneIcon className="w-7 h-7 text-white -rotate-90 transform" />
                    </button>
                </div>
            </div>
        </div>
    );
};

interface QRCodeModalProps {
    store: Store;
    onClose: () => void;
}
const QRCodeModal: React.FC<QRCodeModalProps> = ({ store, onClose }) => {
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${window.location.origin}?store_id=${store.id}`;
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl w-full max-w-sm text-center p-8 relative">
                 <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                    <XIcon />
                </button>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">QR Code da Loja</h2>
                <p className="text-lg font-medium text-indigo-600 mb-4">{store.name}</p>
                <div className="flex justify-center my-4">
                    <img src={qrCodeUrl} alt={`QR Code for ${store.name}`} className="rounded-lg" />
                </div>
                <p className="text-sm text-gray-600">Imprima este QR Code e exiba em sua loja para que os clientes possam se conectar com um consultor instantaneamente.</p>
            </div>
        </div>
    );
};

interface ChatModalProps {
    customer: User;
    consultant: User;
    store: Store;
    product?: Product;
    onClose: () => void;
}
const ChatModal: React.FC<ChatModalProps> = ({ customer, consultant, store, product, onClose }) => {
    type Message = { id: number; text: string; sender: 'CUSTOMER' | 'CONSULTANT' };
    const initialMessage = product 
        ? `Olá! Tenho uma pergunta sobre o produto "${product.name}" da loja "${store.name}".`
        : `Olá! Fui conectado pela loja "${store.name}" e gostaria de ajuda.`;
        
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, text: `Olá, ${customer.name}! Eu sou ${consultant.name}. Como posso te ajudar hoje na ${store.name}?`, sender: 'CONSULTANT' }
    ]);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(scrollToBottom, [messages]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (newMessage.trim() === '') return;

        const userMessage: Message = { id: Date.now(), text: newMessage, sender: 'CUSTOMER' };
        setMessages(prev => [...prev, userMessage]);
        setNewMessage('');
        
        setTimeout(() => {
            const reply: Message = { id: Date.now() + 1, text: 'Entendido. Só um momento enquanto verifico para você.', sender: 'CONSULTANT' };
            setMessages(prev => [...prev, reply]);
        }, 1500);
    };
    
    useEffect(() => {
        if(product) {
            setTimeout(() => {
                 setMessages(prev => [...prev, { id: 2, text: initialMessage, sender: 'CUSTOMER' }]);
                 setTimeout(() => {
                    const reply: Message = { id: 3, text: `Claro! O que você gostaria de saber sobre o ${product.name}?`, sender: 'CONSULTANT' };
                    setMessages(prev => [...prev, reply]);
                 }, 1500)
            }, 1000);
        }
    }, [product, store, initialMessage]);


    return (
        <div className="fixed bottom-0 right-0 sm:bottom-4 sm:right-4 z-50 w-full sm:w-96 h-full sm:h-[600px] bg-white/90 backdrop-blur-lg sm:rounded-2xl shadow-2xl flex flex-col">
            <header className="bg-indigo-600 text-white p-4 flex items-center justify-between sm:rounded-t-2xl">
                <div className="flex items-center">
                    <img src={consultant.avatarUrl} alt={consultant.name} className="w-10 h-10 rounded-full mr-3 ring-2 ring-white"/>
                    <div>
                        <p className="font-semibold">{consultant.name}</p>
                        <p className="text-sm opacity-90">Consultor Online</p>
                    </div>
                </div>
                <button onClick={onClose} className="text-white opacity-80 hover:opacity-100">
                    <XIcon />
                </button>
            </header>
            <main className="flex-1 p-4 overflow-y-auto bg-gray-50/80 space-y-4">
                {messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.sender === 'CUSTOMER' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`rounded-lg px-4 py-2 max-w-xs lg:max-w-md ${msg.sender === 'CUSTOMER' ? 'bg-indigo-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                           {msg.text}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </main>
            <footer className="p-4 border-t border-white/20 bg-white/90 sm:rounded-b-2xl">
                <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                    <input 
                        type="text" 
                        value={newMessage}
                        onChange={e => setNewMessage(e.target.value)}
                        placeholder="Digite sua mensagem..." 
                        className="flex-1 block w-full px-4 py-2 text-base text-gray-900 placeholder-gray-500 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button type="submit" className="p-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-colors">
                        <SendIcon className="w-5 h-5"/>
                    </button>
                </form>
            </footer>
        </div>
    )
};

interface RatingModalProps {
    consultant: User;
    onClose: () => void;
    onSubmit: (consultantId: string, score: number, comment?: string) => void;
}
const RatingModal: React.FC<RatingModalProps> = ({ consultant, onClose, onSubmit }) => {
    const [score, setScore] = useState(0);
    const [hoverScore, setHoverScore] = useState(0);
    const [comment, setComment] = useState("");

    const handleSubmit = () => {
        if (score > 0) {
            onSubmit(consultant.id, score, comment);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl w-full max-w-md p-6 text-center">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Avalie o Atendimento</h2>
                <p className="text-gray-600 mb-4">Como foi sua experiência com {consultant.name}?</p>
                <div className="flex justify-center text-yellow-400 text-4xl mb-4">
                    {[1, 2, 3, 4, 5].map(star => (
                        <button 
                            key={star} 
                            onClick={() => setScore(star)} 
                            onMouseEnter={() => setHoverScore(star)} 
                            onMouseLeave={() => setHoverScore(0)}
                            className="transition-transform transform hover:scale-110"
                        >
                            <StarIcon className="w-10 h-10" filled={star <= (hoverScore || score)} />
                        </button>
                    ))}
                </div>
                <textarea 
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="Deixe um comentário (opcional)"
                    className="w-full h-24 p-2 border border-gray-300 rounded-lg bg-white/80 focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex justify-end space-x-3 mt-4">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300">
                        Pular
                    </button>
                    <button onClick={handleSubmit} disabled={score === 0} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed">
                        Enviar Avaliação
                    </button>
                </div>
            </div>
        </div>
    );
};

interface ReferralModalProps {
    user: User;
    onClose: () => void;
}
const ReferralModal: React.FC<ReferralModalProps> = ({ user, onClose }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        if (user.referralCode) {
            navigator.clipboard.writeText(user.referralCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl w-full max-w-md p-6 text-center relative">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                    <XIcon />
                </button>
                <GiftIcon className="w-16 h-16 text-orange-500 mx-auto mb-4"/>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Indique e Ganhe!</h2>
                <p className="text-gray-600 mb-4">Compartilhe seu código de indicação com amigos. Quando eles se cadastrarem e fizerem a primeira compra, vocês dois ganham bônus!</p>
                <div className="flex justify-center items-center gap-2">
                    <input 
                        type="text" 
                        readOnly 
                        value={user.referralCode} 
                        className="text-center font-mono text-lg p-2 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50/80 w-48"
                    />
                    <button onClick={handleCopy} className="px-4 py-2 font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
                        {copied ? 'Copiado!' : 'Copiar'}
                    </button>
                </div>
            </div>
        </div>
    );
};
