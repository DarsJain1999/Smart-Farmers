import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import {
  Search, SlidersHorizontal, MapPin, Wheat, FileText, Heart,
  ShieldCheck, Info, Plus, ChevronLeft, Trash2, Edit3, ArrowLeft
} from 'lucide-react';
import { Card, Badge, Loader, Button, Input, SearchBar, Pagination, EmptyState, UploadComponent, Alert } from '../components/common/SharedComponents';
import { ProductService, BidService } from '../services/apiServices';

// Validation Schema for Add/Edit Crops Listing
const CropSchema = Yup.object().shape({
  name: Yup.string().required('Crop name is required.'),
  categoryId: Yup.string().required('Category selection is required.'),
  subcategoryId: Yup.string().nullable(),
  price: Yup.number().positive('Price must be greater than zero.').required('Unit price is required.'),
  unit: Yup.string().required('Trading unit (e.g. Ton, kg, Bushel) is required.'),
  quantity: Yup.number().positive('Quantity must be greater than zero.').required('Available quantity is required.'),
  qualityGrade: Yup.string().oneOf(['GRADE_A', 'GRADE_B', 'GRADE_C', 'GRADE_D'], 'Select a valid crop grade.').required('Quality grade is required.'),
  moistureContent: Yup.number().min(0).max(100, 'Moisture percentage cannot exceed 100%.').required('Moisture index is required.'),
  locationCity: Yup.string().required('Location City is required.'),
  locationState: Yup.string().required('Location State is required.'),
  description: Yup.string().min(10, 'Provide a descriptive crop detail (min 10 chars).').required('Description is required.'),
});

// ==========================================
// 1. PRODUCT LIST COMPONENT (MARKETPLACE)
// ==========================================
export const ProductList = () => {
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [sort, setSort] = useState('newest');
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchMarketplace = async () => {
    setLoading(true);
    try {
      const res = await ProductService.listMarketplace({
        search,
        categoryId,
        state: stateFilter,
        sort,
        page,
        limit: 8
      });
      setProducts(res.products || []);
      setTotalPages(res.pages || 1);
      
      if (user) {
        const wishRes = await ProductService.getWishlist();
        setWishlist(wishRes.products || []);
      }
    } catch (e) {
      console.error('Marketplace fetch error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const catRes = await ProductService.getCategories();
        setCategories(catRes.categories || []);
      } catch (e) {
        console.error('Categories load error:', e.message);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    fetchMarketplace();
  }, [categoryId, sort, page]);

  const toggleWishlist = async (productId, e) => {
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await ProductService.toggleWishlist(productId);
      if (res.added) {
        setWishlist([...wishlist, { id: productId }]);
      } else {
        setWishlist(wishlist.filter(w => w.id !== productId));
      }
    } catch (e) {
      console.error('Wishlist action failure:', e.message);
    }
  };

  const isSaved = (productId) => wishlist.some(w => w.id === productId);

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--on-surface)', marginBottom: '8px' }}>
          Agricultural Trading Grains Exchange
        </h1>
        <p style={{ fontSize: '15px', color: 'var(--on-surface-variant)', maxWidth: '600px', margin: '0 auto' }}>
          Explore, filter, and bid directly on verified high-moisture index grains, wheat, rice, and fresh field produce.
        </p>
      </div>

      {/* FILTER PANEL */}
      <Card style={{ marginBottom: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '12px', alignItems: 'center' }}>
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={fetchMarketplace}
            placeholder="Search high-grade crops, grains..."
          />
          <select
            value={categoryId}
            onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
            className="form-control"
            style={{ height: '46px', borderRadius: 'var(--rounded-md)' }}
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input
            type="text"
            placeholder="Filter State (e.g. ND)"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchMarketplace()}
            className="form-control"
            style={{ height: '46px', borderRadius: 'var(--rounded-md)' }}
          />
          <select
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
            className="form-control"
            style={{ height: '46px', borderRadius: 'var(--rounded-md)' }}
          >
            <option value="newest">Newest First</option>
            <option value="lowest_price">Lowest Price</option>
            <option value="highest_price">Highest Price</option>
            <option value="highest_quality">Highest Grade</option>
            <option value="lowest_quantity">Lowest Quantity</option>
          </select>
        </div>
      </Card>

      {/* GRID DISPLAY */}
      {loading ? (
        <Loader text="Loading marketplace catalog listings..." />
      ) : products.length === 0 ? (
        <EmptyState
          title="No crop listings found"
          description="We couldn't find any active listings matching your filters. Try checking a different state or category."
          actionText={user?.role === 'SELLER' ? 'Post Your Harvest' : undefined}
          onActionClick={() => navigate('/products/new')}
        />
      ) : (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
            {products.map((prod) => (
              <Card
                key={prod.id}
                onClick={() => navigate(`/products/${prod.id}`)}
                padding="0"
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                <div style={{ height: '160px', backgroundColor: 'var(--surface-container-high)', position: 'relative' }} className="flex-center">
                  <Wheat size={56} style={{ color: 'var(--outline)' }} />
                  <button
                    onClick={(e) => toggleWishlist(prod.id, e)}
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'rgba(255, 255, 255, 0.9)',
                      border: 'none',
                      borderRadius: 'var(--rounded-full)',
                      padding: '8px',
                      cursor: 'pointer',
                      color: isSaved(prod.id) ? 'var(--error)' : 'var(--outline)'
                    }}
                    className="flex-center"
                  >
                    <Heart size={16} fill={isSaved(prod.id) ? 'var(--error)' : 'none'} />
                  </button>
                  {prod.status === 'DRAFT' && (
                    <Badge type="warning" style={{ position: 'absolute', top: '12px', left: '12px' }}>DRAFT</Badge>
                  )}
                </div>
                <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary)' }}>{prod.category_name}</span>
                      <Badge type={prod.quality_grade === 'GRADE_A' ? 'success' : 'info'}>
                        {prod.quality_grade.replace('_', ' ')}
                      </Badge>
                    </div>
                    <h3 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '6px' }}>{prod.name}</h3>
                    <p style={{ fontSize: '12.5px', color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '12px' }}>
                      <MapPin size={14} /> {prod.location_city}, {prod.location_state}
                    </p>
                  </div>
                  <div>
                    <div style={{ height: '1px', backgroundColor: 'var(--surface-container-high)', margin: '8px 0' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Trading Price</div>
                        <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--primary)' }}>
                          ${prod.price} <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--on-surface-variant)' }}>/ {prod.unit}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Qty Available</div>
                        <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                          {prod.quantity} {prod.unit}s
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. PRODUCT DETAILS COMPONENT
// ==========================================
export const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [bidAmount, setBidAmount] = useState('');
  const [bidQty, setBidQty] = useState('');
  const [bidError, setBidError] = useState('');
  const [bidSuccess, setBidSuccess] = useState('');
  const [bidLoading, setBidLoading] = useState(false);

  useEffect(() => {
    const loadDetails = async () => {
      setLoading(true);
      try {
        const res = await ProductService.getDetails(id);
        setProduct(res.product);
        setBidAmount(res.product.price);
        setBidQty(res.product.quantity);
      } catch (e) {
        console.error('Details fetch failure:', e.message);
      } finally {
        setLoading(false);
      }
    };
    loadDetails();
  }, [id]);

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    setBidError('');
    setBidSuccess('');

    if (!user) {
      navigate('/login');
      return;
    }

    if (!bidAmount || bidAmount <= 0) {
      setBidError('Enter a valid bid offer amount.');
      return;
    }
    if (!bidQty || bidQty <= 0) {
      setBidError('Enter a valid quantity.');
      return;
    }

    setBidLoading(true);
    try {
      await BidService.createBid({
        productId: product.id,
        bidAmount: parseFloat(bidAmount),
        quantity: parseFloat(bidQty)
      });
      setBidSuccess('Bid offer successfully submitted! 7-day default countdown timer started.');
    } catch (err) {
      setBidError(err.message);
    } finally {
      setBidLoading(false);
    }
  };

  const handleOwnerDelete = async () => {
    if (window.confirm('Delete this crop listing permanently?')) {
      try {
        await ProductService.deleteProduct(product.id);
        navigate('/dashboard');
      } catch (err) {
        alert(err.message);
      }
    }
  };

  if (loading) return <Loader text="Harvesting detailed crop profiles..." />;
  if (!product) return <div className="container flex-center" style={{ minHeight: '50vh' }}><h3>Crop profile not found.</h3></div>;

  const isOwner = user && user.id === product.seller_id;

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <Link to="/products" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', textDecoration: 'none', fontWeight: 600, marginBottom: '24px' }}>
        <ArrowLeft size={16} /> Back to Grains Exchange
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '32px' }}>
        {/* LEFT COLUMN: DETAILS */}
        <div>
          <div style={{ height: '320px', backgroundColor: 'var(--surface-container-high)', borderRadius: 'var(--rounded-xl)', marginBottom: '24px' }} className="flex-center">
            <Wheat size={96} style={{ color: 'var(--outline)' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: 800 }}>{product.name}</h1>
              <p style={{ fontSize: '13.5px', color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                <MapPin size={16} /> {product.location_city}, {product.location_state} | Listed by {product.seller_name || 'Farmer'}
              </p>
            </div>
            <Badge type={product.quality_grade === 'GRADE_A' ? 'success' : 'info'} style={{ fontSize: '13px', padding: '6px 12px' }}>
              {product.quality_grade.replace('_', ' ')}
            </Badge>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', margin: '24px 0' }}>
            <Card padding="14px" style={{ backgroundColor: 'var(--surface-container-low)' }}>
              <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Moisture Index</div>
              <div style={{ fontSize: '16px', fontWeight: 800 }}>{product.moisture_content}%</div>
            </Card>
            <Card padding="14px" style={{ backgroundColor: 'var(--surface-container-low)' }}>
              <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Verified Certified</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={18} /> Yes
              </div>
            </Card>
            <Card padding="14px" style={{ backgroundColor: 'var(--surface-container-low)' }}>
              <div style={{ fontSize: '11px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Listing Status</div>
              <div style={{ fontSize: '16px', fontWeight: 800 }}>{product.status}</div>
            </Card>
          </div>

          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>Crop Description</h3>
          <p style={{ fontSize: '14px', color: 'var(--on-surface-variant)', lineHeight: 1.6, marginBottom: '24px' }}>
            {product.description}
          </p>

          {product.document_urls && product.document_urls.length > 0 && (
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>Quality Certification Files</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {product.document_urls.map((url, idx) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '13px',
                      color: 'var(--primary)',
                      textDecoration: 'none',
                      padding: '10px',
                      borderRadius: 'var(--rounded-sm)',
                      backgroundColor: 'var(--surface-container-low)',
                      border: '1px solid var(--outline-variant)'
                    }}
                  >
                    <FileText size={16} /> Quality_Certification_Report_{idx + 1}.pdf
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: NEGOTIATION DECK */}
        <div>
          {isOwner ? (
            <Card elevation={2} padding="24px" style={{ borderLeft: '4px solid var(--secondary)' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Farmer Operator Desk</h3>
              <p style={{ fontSize: '13.5px', color: 'var(--on-surface-variant)', marginBottom: '20px' }}>
                This is your crop listing page. You can edit parameters or delete it.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Button variant="outlined" icon={Edit3} onClick={() => navigate(`/products/${product.id}/edit`)} fullWidth>
                  Edit Crop Listing
                </Button>
                <Button variant="danger" icon={Trash2} onClick={handleOwnerDelete} fullWidth>
                  Delete Crop Listing
                </Button>
              </div>
            </Card>
          ) : (
            <Card elevation={2} padding="24px">
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Trading Bid Offer Desk</h3>
              
              <Alert message={bidError} type="error" />
              <Alert message={bidSuccess} type="success" />

              <form onSubmit={handlePlaceBid} className="flex-center" style={{ flexDirection: 'column', gap: '12px', width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: '13.5px', fontWeight: 600, color: 'var(--on-surface-variant)', marginBottom: '8px' }}>
                  <span>Asking Base Price</span>
                  <span style={{ color: 'var(--primary)' }}>${product.price} / {product.unit}</span>
                </div>

                <Input
                  label="Your Bid Unit Price ($)"
                  name="bidAmount"
                  type="number"
                  step="0.01"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />

                <Input
                  label={`Requested Quantity (${product.unit}s)`}
                  name="bidQty"
                  type="number"
                  value={bidQty}
                  onChange={(e) => setBidQty(e.target.value)}
                  placeholder="0"
                  required
                />

                <Button type="submit" variant="primary" fullWidth loading={bidLoading}>
                  Submit Crop Bid Offer
                </Button>
              </form>

              <div style={{ height: '1px', backgroundColor: 'var(--surface-container-high)', margin: '16px 0' }} />
              
              <div className="flex-center" style={{ gap: '10px', alignItems: 'flex-start' }}>
                <Info size={16} style={{ color: 'var(--outline)', flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '11.5px', color: 'var(--on-surface-variant)' }}>
                  Placing bids automatically initiates a communication channel thread with the seller. Direct messaging with mock image transfers available inside Negotiation Timeline.
                </span>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. PRODUCT FORM COMPONENT (CREATE / EDIT)
// ==========================================
export const ProductForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [initialValues, setInitialValues] = useState({
    name: '',
    categoryId: '',
    subcategoryId: '',
    price: '',
    unit: 'Ton',
    quantity: '',
    qualityGrade: 'GRADE_A',
    moistureContent: '',
    locationCity: '',
    locationState: '',
    description: '',
    status: 'DRAFT',
    documentUrls: []
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await ProductService.getCategories();
        setCategories(res.categories || []);
      } catch (e) {
        console.error('Categories error:', e.message);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    if (isEdit) {
      const loadProduct = async () => {
        setLoading(true);
        try {
          const res = await ProductService.getDetails(id);
          const p = res.product;
          
          setInitialValues({
            name: p.name,
            categoryId: p.category_id,
            subcategoryId: p.subcategory_id || '',
            price: p.price,
            unit: p.unit,
            quantity: p.quantity,
            qualityGrade: p.quality_grade,
            moistureContent: p.moisture_content,
            locationCity: p.location_city,
            locationState: p.location_state,
            description: p.description,
            status: p.status,
            documentUrls: p.document_urls || []
          });

          if (p.category_id) {
            const subRes = await ProductService.getSubcategories(p.category_id);
            setSubcategories(subRes.subcategories || []);
          }
        } catch (e) {
          setErrorMsg(e.message);
        } finally {
          setLoading(false);
        }
      };
      loadProduct();
    }
  }, [id, isEdit]);

  const handleCategoryChange = async (catId, setFieldValue) => {
    setFieldValue('categoryId', catId);
    setFieldValue('subcategoryId', '');
    if (catId) {
      try {
        const subRes = await ProductService.getSubcategories(catId);
        setSubcategories(subRes.subcategories || []);
      } catch (e) {
        console.error('Subcategory load error:', e.message);
      }
    } else {
      setSubcategories([]);
    }
  };

  const handleFormSubmit = async (values, { setSubmitting }) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      if (isEdit) {
        await ProductService.updateProduct(id, values);
        setSuccessMsg('Crop listing updated successfully!');
      } else {
        await ProductService.addProduct(values);
        setSuccessMsg('New crop listing added successfully!');
      }
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (e) {
      setErrorMsg(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Loading crop parameters..." />;

  return (
    <div className="container" style={{ padding: '32px var(--spacing-md)' }}>
      <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', textDecoration: 'none', fontWeight: 600, marginBottom: '24px' }}>
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      <Card style={{ maxWidth: '720px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '6px' }}>
          {isEdit ? 'Modify Agricultural Crop Listing' : 'List New Harvested Crops'}
        </h2>
        <p style={{ fontSize: '13.5px', color: 'var(--on-surface-variant)', marginBottom: '24px' }}>
          Verify moisture values and select the correct grading details to minimize dispute counts.
        </p>

        <Alert message={errorMsg} type="error" />
        <Alert message={successMsg} type="success" />

        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={CropSchema}
          onSubmit={handleFormSubmit}
        >
          {({ errors, touched, handleChange, handleBlur, values, setFieldValue, isSubmitting }) => (
            <Form className="flex-center" style={{ flexDirection: 'column', gap: '10px', width: '100%' }}>
              <Input
                label="Crop Title Name"
                name="name"
                placeholder="High Moisture Hard Red Winter Wheat"
                value={values.name}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.name}
                touched={touched.name}
                required
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', width: '100%' }}>
                <div className="form-group">
                  <label className="form-label">Crop Category <span style={{ color: 'var(--error)' }}>*</span></label>
                  <select
                    name="categoryId"
                    value={values.categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value, setFieldValue)}
                    onBlur={handleBlur}
                    className="form-control"
                    style={{ borderColor: errors.categoryId && touched.categoryId ? 'var(--error)' : undefined }}
                  >
                    <option value="">Select Category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  {errors.categoryId && touched.categoryId && <div className="form-error">{errors.categoryId}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label">Subcategory</label>
                  <select
                    name="subcategoryId"
                    value={values.subcategoryId}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className="form-control"
                  >
                    <option value="">Select Subcategory</option>
                    {subcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gap: '16px', width: '100%' }}>
                <Input
                  label="Unit Price ($)"
                  name="price"
                  type="number"
                  step="0.01"
                  placeholder="340.00"
                  value={values.price}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.price}
                  touched={touched.price}
                  required
                />

                <div className="form-group">
                  <label className="form-label">Trading Unit <span style={{ color: 'var(--error)' }}>*</span></label>
                  <select
                    name="unit"
                    value={values.unit}
                    onChange={handleChange}
                    className="form-control"
                  >
                    <option value="Ton">Ton</option>
                    <option value="kg">kg</option>
                    <option value="Bushel">Bushel</option>
                    <option value="Pound">Pound</option>
                  </select>
                </div>

                <Input
                  label="Available Quantity"
                  name="quantity"
                  type="number"
                  placeholder="120"
                  value={values.quantity}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.quantity}
                  touched={touched.quantity}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', width: '100%' }}>
                <div className="form-group">
                  <label className="form-label">Quality Grade <span style={{ color: 'var(--error)' }}>*</span></label>
                  <select
                    name="qualityGrade"
                    value={values.qualityGrade}
                    onChange={handleChange}
                    className="form-control"
                  >
                    <option value="GRADE_A">Grade A (Premium/Highest)</option>
                    <option value="GRADE_B">Grade B (Good Quality)</option>
                    <option value="GRADE_C">Grade C (Standard Quality)</option>
                    <option value="GRADE_D">Grade D (Sub-standard)</option>
                  </select>
                </div>

                <Input
                  label="Moisture Content (%)"
                  name="moistureContent"
                  type="number"
                  placeholder="12"
                  value={values.moistureContent}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.moistureContent}
                  touched={touched.moistureContent}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', width: '100%' }}>
                <Input
                  label="Location City"
                  name="locationCity"
                  placeholder="Fargo"
                  value={values.locationCity}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.locationCity}
                  touched={touched.locationCity}
                  required
                />
                <Input
                  label="Location State"
                  name="locationState"
                  placeholder="ND"
                  value={values.locationState}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.locationState}
                  touched={touched.locationState}
                  required
                />
              </div>

              <div className="form-group" style={{ width: '100%' }}>
                <label className="form-label">Crop Details Description <span style={{ color: 'var(--error)' }}>*</span></label>
                <textarea
                  name="description"
                  rows={4}
                  placeholder="Describe your crop condition, packaging details, and harvest dates..."
                  value={values.description}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className="form-control"
                  style={{
                    borderColor: errors.description && touched.description ? 'var(--error)' : undefined,
                    resize: 'vertical'
                  }}
                />
                {errors.description && touched.description && <div className="form-error">{errors.description}</div>}
              </div>

              <UploadComponent
                onUpload={(urls) => setFieldValue('documentUrls', urls)}
                label="Quality Certification Reports (e.g. USDA reports, lab moisture checks)"
              />

              <div className="form-group" style={{ width: '100%' }}>
                <label className="form-label">Save Listing Status</label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <label className="flex-center" style={{ gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="status"
                      value="DRAFT"
                      checked={values.status === 'DRAFT'}
                      onChange={handleChange}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span style={{ fontSize: '13.5px', fontWeight: 600 }}>Save Draft</span>
                  </label>
                  <label className="flex-center" style={{ gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="status"
                      value="ACTIVE"
                      checked={values.status === 'ACTIVE'}
                      onChange={handleChange}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span style={{ fontSize: '13.5px', fontWeight: 600 }}>Publish Active</span>
                  </label>
                </div>
              </div>

              <Button type="submit" variant="primary" fullWidth loading={isSubmitting} style={{ marginTop: '16px' }}>
                {isEdit ? 'Save Changes' : 'Publish Crop Listing'}
              </Button>
            </Form>
          )}
        </Formik>
      </Card>
    </div>
  );
};
