// Steps for the Instrument Booking Guidance vertical flow / timeline.
export const guidanceSteps = [
  { icon: 'Search', title: 'Choose Instrument', text: 'Browse the catalogue and select the instrument suited to your analysis.' },
  { icon: 'FileText', title: 'Read Instrument Details', text: 'Read specifications, applications, technical staff info, and pricing.' },
  { icon: 'ClipboardList', title: 'Select Analysis & Fill Job Order', text: 'Choose the required analysis / charge options and complete the job order form.' },
  { icon: 'Calculator', title: 'Dynamic Price Calculation', text: 'The payable amount is calculated automatically from your institute type — no payment is taken yet.' },
  { icon: 'FileCheck', title: 'Job Order PDF Generated', text: 'On submission the portal generates your Job Order PDF.' },
  { icon: 'Mail', title: 'Sent to Technical Staff', text: 'The Job Order PDF is automatically emailed to the assigned Technical Staff.' },
  { icon: 'FlaskConical', title: 'Sample Received & Testing', text: 'Staff receive your sample, carry out the testing, and mark it completed.' },
  { icon: 'FolderDown', title: 'Results Uploaded', text: 'Once testing is complete, staff upload your results and the portal requests payment.' },
  { icon: 'IndianRupee', title: 'Complete Payment', text: 'Pay the charges only after your results are ready. You are notified by email that payment is required.' },
  { icon: 'CheckCircle2', title: 'Results Unlocked', text: 'As soon as your payment is completed, your results are unlocked and available to view.' },
]

// About-page highlight cards
export const aboutHighlights = [
  { icon: 'Target', title: 'Our Mission', text: 'To provide world-class instrumentation and technical expertise that empowers innovative research and fosters collaboration.' },
  { icon: 'Eye', title: 'Our Vision', text: 'To be a premier instrumentation facility recognised for excellence, innovation, and reliable service.' },
  { icon: 'Award', title: 'Our Objectives', text: 'To maintain high-end instruments, promote technical competence, and ensure optimal utilisation of resources.' },
  { icon: 'Users', title: 'Who We Serve', text: 'External researchers, academic institutions, and industry users from across the country and abroad. IIT Guwahati members use a separate internal portal.' },
]

export const aboutStats = [
  { value: '25+', label: 'Advanced Instruments' },
  { value: '15+', label: 'Expert Staff' },
  { value: '20+', label: 'Departments Served' },
  { value: '5000+', label: 'Users Every Year' },
]

// Admin dashboard charts (dummy)
export const monthlyJobOrders = [
  { month: 'Jan', orders: 48 },
  { month: 'Feb', orders: 62 },
  { month: 'Mar', orders: 75 },
  { month: 'Apr', orders: 58 },
  { month: 'May', orders: 89 },
  { month: 'Jun', orders: 94 },
]

export const instrumentUsageShare = [
  { name: 'XRD', value: 521 },
  { name: 'NMR', value: 489 },
  { name: 'UV-Vis', value: 442 },
  { name: 'FTIR', value: 398 },
  { name: 'FESEM', value: 312 },
]
