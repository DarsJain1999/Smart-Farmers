import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { Key, Mail, User, ShieldCheck, Phone, MapPin, Building, Globe, Loader2, Wheat } from 'lucide-react';
import { authActions } from '../redux/slices';
import { AuthService } from '../services/apiServices';
import { Input, Button, Alert, Card } from '../components/common/SharedComponents';

// ==========================================
// YUP VALIDATION SCHEMAS
// ==========================================
const LoginSchema = Yup.object().shape({
  email: Yup.string().email('Please enter a valid email address.').required('Email address is required.'),
  password: Yup.string().min(6, 'Password must be at least 6 characters long.').required('Password is required.'),
});

const RegisterStep1Schema = Yup.object().shape({
  fullName: Yup.string().required('Full name is required.'),
  email: Yup.string().email('Please enter a valid email.').required('Email is required.'),
  password: Yup.string().min(6, 'Password must be at least 6 characters.').required('Password is required.'),
  role: Yup.string().oneOf(['BUYER', 'SELLER'], 'Please select a valid role.').required('Account type role is required.'),
});

const RegisterStep2Schema = Yup.object().shape({
  companyName: Yup.string().required('Business / Farm company name is required.'),
  address: Yup.string().required('Farm/Office address details required.'),
  city: Yup.string().required('City is required.'),
  state: Yup.string().required('State is required.'),
  zipCode: Yup.string().matches(/^[0-9]{5,6}$/, 'Enter a valid Zip Code.').required('Zip Code is required.'),
});

const RegisterStep3Schema = Yup.object().shape({
  phone: Yup.string().matches(/^[0-9+ ]{10,14}$/, 'Enter a valid phone number.').required('Phone number is required for SMS authentication.'),
  agreeToTerms: Yup.boolean().oneOf([true], 'You must accept the terms & conditions.').required(),
});

// ==========================================
// LOGIN COMPONENT
// ==========================================
export const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector(state => state.auth);
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = async (values) => {
    dispatch(authActions.authStart());
    try {
      const res = await AuthService.login({ ...values, rememberMe });
      dispatch(authActions.authSuccess({ token: res.accessToken, user: res.user }));
      navigate('/dashboard');
    } catch (err) {
      dispatch(authActions.authFailure(err.message));
    }
  };

  return (
    <div className="flex-center" style={{ minHeight: '80vh', padding: '24px 0' }}>
      <Card style={{ width: '100%', maxWidth: '440px' }} elevation={2}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div className="flex-center" style={{
            width: '56px',
            height: '56px',
            borderRadius: 'var(--rounded-full)',
            backgroundColor: 'rgba(13, 99, 27, 0.08)',
            color: 'var(--primary)',
            margin: '0 auto 16px'
          }}>
            <Wheat size={28} />
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--on-surface)' }}>Smart Farmers Marketplace</h2>
          <p style={{ fontSize: '13.5px', color: 'var(--on-surface-variant)', marginTop: '6px' }}>
            Enterprise trading bridge for local farmers & direct buyers
          </p>
        </div>

        <Alert message={error} type="error" />

        <Formik
          initialValues={{ email: '', password: '' }}
          validationSchema={LoginSchema}
          onSubmit={handleSubmit}
        >
          {({ errors, touched, handleChange, handleBlur, values }) => (
            <Form className="flex-center" style={{ flexDirection: 'column', gap: '8px', width: '100%' }}>
              <Input
                label="Email Address"
                name="email"
                type="email"
                icon={Mail}
                placeholder="farmer@company.com"
                value={values.email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.email}
                touched={touched.email}
                required
              />

              <Input
                label="Password"
                name="password"
                type="password"
                icon={Key}
                placeholder="••••••••"
                value={values.password}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.password}
                touched={touched.password}
                required
              />

              <div className="flex-center" style={{
                justifyContent: 'space-between',
                width: '100%',
                margin: '8px 0 16px',
                fontSize: '13px'
              }}>
                <label className="flex-center" style={{ gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span style={{ fontWeight: 500, color: 'var(--on-surface-variant)' }}>Remember Me</span>
                </label>
                <Link to="/forgot-password" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
                  Forgot Password?
                </Link>
              </div>

              <Button type="submit" variant="primary" fullWidth loading={loading}>
                Sign In
              </Button>
            </Form>
          )}
        </Formik>

        <p style={{ textAlign: 'center', fontSize: '13.5px', color: 'var(--on-surface-variant)', marginTop: '24px' }}>
          New to the exchange?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
            Register Account
          </Link>
        </p>
      </Card>
    </div>
  );
};

// ==========================================
// MULTI-STEP REGISTER COMPONENT
// ==========================================
export const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { registrationStep, regData, loading, error } = useSelector(state => state.auth);

  const handleNextStep = (values) => {
    dispatch(authActions.updateRegistrationData(values));
    dispatch(authActions.setRegistrationStep(registrationStep + 1));
  };

  const handlePrevStep = () => {
    dispatch(authActions.setRegistrationStep(registrationStep - 1));
  };

  const handleFinalSubmit = async (values) => {
    dispatch(authActions.authStart());
    const finalData = { ...regData, ...values };
    try {
      const res = await AuthService.register(finalData);
      dispatch(authActions.authSuccess({ token: res.accessToken, user: res.user }));
      dispatch(authActions.clearRegistration());
      navigate('/dashboard');
    } catch (err) {
      dispatch(authActions.authFailure(err.message));
    }
  };

  const renderStepIndicator = () => {
    const steps = ['Account Info', 'Business Details', 'Verification Check'];
    return (
      <div className="flex-center" style={{ gap: '16px', marginBottom: '32px', width: '100%', justifyContent: 'space-between' }}>
        {steps.map((label, idx) => {
          const stepNum = idx + 1;
          const isActive = registrationStep === stepNum;
          const isCompleted = registrationStep > stepNum;
          
          return (
            <div key={idx} className="flex-center" style={{ flexDirection: 'column', gap: '6px', flex: 1 }}>
              <div className="flex-center" style={{
                width: '28px',
                height: '28px',
                borderRadius: 'var(--rounded-full)',
                backgroundColor: isCompleted ? 'var(--primary)' : isActive ? 'var(--primary-container)' : 'var(--surface-container-high)',
                color: isCompleted || isActive ? 'var(--on-primary)' : 'var(--on-surface-variant)',
                fontSize: '12px',
                fontWeight: 700
              }}>
                {isCompleted ? <Check size={14} /> : stepNum}
              </div>
              <span style={{
                fontSize: '11px',
                fontWeight: 600,
                color: isActive ? 'var(--primary)' : 'var(--on-surface-variant)',
                textAlign: 'center'
              }}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex-center" style={{ minHeight: '80vh', padding: '24px 0' }}>
      <Card style={{ width: '100%', maxWidth: '500px' }} elevation={2}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--on-surface)' }}>Join the Marketplace</h2>
          <p style={{ fontSize: '13px', color: 'var(--on-surface-variant)', marginTop: '4px' }}>
            Setup your portal settings in 3 easy steps
          </p>
        </div>

        {renderStepIndicator()}
        <Alert message={error} type="error" />

        {/* STEP 1: BASIC ACCOUNT INFO */}
        {registrationStep === 1 && (
          <Formik
            initialValues={{
              fullName: regData.fullName || '',
              email: regData.email || '',
              password: regData.password || '',
              role: regData.role || 'BUYER',
            }}
            validationSchema={RegisterStep1Schema}
            onSubmit={handleNextStep}
          >
            {({ errors, touched, handleChange, handleBlur, values }) => (
              <Form className="flex-center" style={{ flexDirection: 'column', gap: '6px', width: '100%' }}>
                <Input
                  label="Full Name"
                  name="fullName"
                  icon={User}
                  placeholder="Johnathan Doe"
                  value={values.fullName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.fullName}
                  touched={touched.fullName}
                  required
                />
                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  icon={Mail}
                  placeholder="john@farmcorp.com"
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.email}
                  touched={touched.email}
                  required
                />
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  icon={Key}
                  placeholder="••••••••"
                  value={values.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.password}
                  touched={touched.password}
                  required
                />

                <div className="form-group" style={{ width: '100%' }}>
                  <label className="form-label">Account Role Type <span style={{ color: 'var(--error)' }}>*</span></label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '6px' }}>
                    <div
                      onClick={() => handleChange({ target: { name: 'role', value: 'BUYER' } })}
                      className="flex-center card-premium"
                      style={{
                        padding: '14px',
                        cursor: 'pointer',
                        borderColor: values.role === 'BUYER' ? 'var(--primary)' : undefined,
                        backgroundColor: values.role === 'BUYER' ? 'rgba(13, 99, 27, 0.03)' : undefined
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700, color: values.role === 'BUYER' ? 'var(--primary)' : 'var(--on-surface-variant)' }}>
                        Crops Buyer
                      </span>
                    </div>
                    <div
                      onClick={() => handleChange({ target: { name: 'role', value: 'SELLER' } })}
                      className="flex-center card-premium"
                      style={{
                        padding: '14px',
                        cursor: 'pointer',
                        borderColor: values.role === 'SELLER' ? 'var(--primary)' : undefined,
                        backgroundColor: values.role === 'SELLER' ? 'rgba(13, 99, 27, 0.03)' : undefined
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 700, color: values.role === 'SELLER' ? 'var(--primary)' : 'var(--on-surface-variant)' }}>
                        Farmer / Seller
                      </span>
                    </div>
                  </div>
                </div>

                <Button type="submit" variant="primary" fullWidth style={{ marginTop: '12px' }}>
                  Continue to Business Details
                </Button>
              </Form>
            )}
          </Formik>
        )}

        {/* STEP 2: BUSINESS DETAILS */}
        {registrationStep === 2 && (
          <Formik
            initialValues={{
              companyName: regData.companyName || '',
              address: regData.address || '',
              city: regData.city || '',
              state: regData.state || '',
              zipCode: regData.zipCode || '',
            }}
            validationSchema={RegisterStep2Schema}
            onSubmit={handleNextStep}
          >
            {({ errors, touched, handleChange, handleBlur, values }) => (
              <Form className="flex-center" style={{ flexDirection: 'column', gap: '6px', width: '100%' }}>
                <Input
                  label="Farm / Company Name"
                  name="companyName"
                  icon={Building}
                  placeholder="Green Meadow Cooperative"
                  value={values.companyName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.companyName}
                  touched={touched.companyName}
                  required
                />
                <Input
                  label="Office / Farm Street Address"
                  name="address"
                  icon={MapPin}
                  placeholder="404 Wheat Field Road"
                  value={values.address}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.address}
                  touched={touched.address}
                  required
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', width: '100%' }}>
                  <Input
                    label="City"
                    name="city"
                    placeholder="Grand Forks"
                    value={values.city}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors.city}
                    touched={touched.city}
                    required
                  />
                  <Input
                    label="State"
                    name="state"
                    placeholder="North Dakota"
                    value={values.state}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors.state}
                    touched={touched.state}
                    required
                  />
                </div>
                <Input
                  label="Zip Code"
                  name="zipCode"
                  placeholder="58201"
                  value={values.zipCode}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.zipCode}
                  touched={touched.zipCode}
                  required
                />

                <div className="flex-center" style={{ gap: '12px', width: '100%', marginTop: '16px' }}>
                  <Button type="button" variant="outlined" fullWidth onClick={handlePrevStep}>
                    Back
                  </Button>
                  <Button type="submit" variant="primary" fullWidth>
                    Continue
                  </Button>
                </div>
              </Form>
            )}
          </Formik>
        )}

        {/* STEP 3: PHONE VERIFICATION & TERMS */}
        {registrationStep === 3 && (
          <Formik
            initialValues={{
              phone: regData.phone || '',
              agreeToTerms: false
            }}
            validationSchema={RegisterStep3Schema}
            onSubmit={handleFinalSubmit}
          >
            {({ errors, touched, handleChange, handleBlur, values }) => (
              <Form className="flex-center" style={{ flexDirection: 'column', gap: '6px', width: '100%' }}>
                <Input
                  label="Secure Phone Number"
                  name="phone"
                  icon={Phone}
                  placeholder="+1 701 555 0199"
                  value={values.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.phone}
                  touched={touched.phone}
                  required
                />

                <div className="card-premium" style={{
                  padding: '14px',
                  backgroundColor: 'var(--surface-container-low)',
                  border: '1px solid var(--outline-variant)',
                  fontSize: '12.5px',
                  color: 'var(--on-surface-variant)',
                  width: '100%',
                  margin: '8px 0'
                }}>
                  <p style={{ fontWeight: 600, color: 'var(--on-surface)', marginBottom: '4px' }}>
                    SMS Verification Policy:
                  </p>
                  By submitting this cell phone number, you agree to receive secondary authentication messages to log in securely, update agricultural bid counts, and receive prompt notifications.
                </div>

                <div className="form-group" style={{ width: '100%', margin: '8px 0 16px' }}>
                  <label className="flex-center" style={{ gap: '10px', cursor: 'pointer', justifyContent: 'flex-start' }}>
                    <input
                      type="checkbox"
                      name="agreeToTerms"
                      checked={values.agreeToTerms}
                      onChange={handleChange}
                      style={{ accentColor: 'var(--primary)', width: '18px', height: '18px' }}
                    />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--on-surface)' }}>
                      I agree to the <Link to="/privacy-policy" target="_blank" style={{ color: 'var(--primary)', textDecoration: 'none' }}>Terms & Privacy Policy</Link>
                    </span>
                  </label>
                  {errors.agreeToTerms && (
                    <div className="form-error">You must accept the terms before proceeding.</div>
                  )}
                </div>

                <div className="flex-center" style={{ gap: '12px', width: '100%' }}>
                  <Button type="button" variant="outlined" fullWidth onClick={handlePrevStep} disabled={loading}>
                    Back
                  </Button>
                  <Button type="submit" variant="primary" fullWidth loading={loading}>
                    Complete Signup
                  </Button>
                </div>
              </Form>
            )}
          </Formik>
        )}

        <p style={{ textAlign: 'center', fontSize: '13.5px', color: 'var(--on-surface-variant)', marginTop: '24px' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
            Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
};
