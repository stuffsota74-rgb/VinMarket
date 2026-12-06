import { LanguageCode } from './types';

export interface Translations {
  brand: string;
  navHome: string;
  navSell: string;
  navOrdersTrades: string;
  navDashboard: string;
  navAdmin: string;
  navProfile: string;
  signIn: string;
  signedOutMsg: string;
  switchedAccountMsg: string;
  footerTagline: string;
  footerSafety: string;
  mobileHome: string;
  mobileSearch: string;
  mobileSell: string;
  mobileActivity: string;
  mobileProfile: string;

  // Disclaimer sign
  scamDisclaimerTitle: string;
  scamDisclaimerBody: string;
  cashOnlyBadge: string;
  acknowledgeScamRisk: string;

  // Marketplace
  verifiedBannerKicker: string;
  welcomeTitle: string;
  welcomeSub: string;
  browseListings: string;
  listAnItem: string;
  searchPlaceholder: string;
  sortNewest: string;
  sortPopular: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  filters: string;
  conditionLabel: string;
  allConditions: string;
  campusLabel: string;
  allCampuses: string;
  maxPriceLabel: string;
  anyPrice: string;
  tradeableOnlyLabel: string;
  allItemsOption: string;
  tradeableOption: string;
  resetFilters: string;
  allCategories: string;
  featuredTitle: string;
  featuredSub: string;
  popularTitle: string;
  popularSub: string;
  recentTitle: string;
  filteredResults: string;
  itemSingular: string;
  itemPlural: string;
  noMatchesTitle: string;
  noMatchesDesc: string;
  emptyMarketplaceTitle: string;
  emptyMarketplaceDesc: string;
  catalogErrorTitle: string;
  catalogErrorRetryBtn: string;
  showAllListings: string;
  availableShort: string;
  buyNow: string;
  tradeOpenTag: string;
  cashMeetupTag: string;
  handoffsLabel: string;
  scrollLeft: string;
  scrollRight: string;

  // Product detail / Cash Checkout / Trade Proposal
  confirmCashOrderTitle: string;
  orderPlacedTitle: string;
  proposeTradeTitle: string;
  tradeSentTitle: string;
  reportListingTitle: string;
  listedOn: string;
  viewsCount: string;
  savePercent: string;
  availabilityLabel: string;
  inStockSuffix: string;
  deliveryLabel: string;
  tradeAcceptedLabel: string;
  tradeCashOnlyLabel: string;
  tradeLookingFor: string;
  handoffReputationTitle: string;
  overallHandoffScore: string;
  onTimeHandoff: string;
  itemAccuracy: string;
  recentFeedback: string;
  reviewsCount: string;
  topHandoffBadge: string;
  trustedSellerBadge: string;
  newSellerBadge: string;
  quantityLabel: string;
  yourOwnListing: string;
  soldOut: string;
  buyWithCashBtn: string;
  proposeTradeBtn: string;
  verifiedOnlyNote: string;
  reportListingBtn: string;
  meetupSpotLabel: string;
  meetupMethodLabel: string;
  meetupNoteLabel: string;
  meetupNotePlaceholder: string;
  cashPaymentBoxTitle: string;
  cashPaymentBoxDesc: string;
  orderSummaryTitle: string;
  itemSubtotalLabel: string;
  onlinePaymentFeeLabel: string;
  noOnlinePaymentValue: string;
  totalCashDueLabel: string;
  confirmCashOrderBtn: string;
  confirmingOrder: string;
  orderSuccessDesc: string;
  bringCashReminder: string;
  doneBtn: string;

  // Trade Proposal Form
  offerExistingListing: string;
  offerCustomItem: string;
  selectYourListingLabel: string;
  noActiveListingsForTrade: string;
  offeredItemNameLabel: string;
  offeredItemNamePlaceholder: string;
  offeredConditionLabel: string;
  offeredNoteLabel: string;
  offeredNotePlaceholder: string;
  cashAdjustmentLabel: string;
  cashAdjustmentHint: string;
  evenSwapLabel: string;
  youAddCashLabel: string;
  theyAddCashLabel: string;
  sendTradeProposalBtn: string;
  sendingTrade: string;
  tradeSuccessDesc: string;

  // Report Form
  reportHeading: string;
  reportSub: string;
  reportReasonLabel: string;
  reportDetailsLabel: string;
  reportDetailsPlaceholder: string;
  submitReportBtn: string;
  submitting: string;
  cancelBtn: string;

  // Sell View
  sellSignInTitle: string;
  sellSignInSub: string;
  sellSignInBtn: string;
  sellHeaderNew: string;
  sellHeaderEdit: string;
  sellHeaderSub: string;
  cancelEditBtn: string;
  verifyReqTitle: string;
  verifyReqSub: string;
  verifyNowBtn: string;
  productNameLabel: string;
  productNamePlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  imagesLabel: string;
  uploadingText: string;
  addPhotoText: string;
  imageRequiredError: string;
  imageFormatError: string;
  imageSizeError: string;
  categoryLabel: string;
  sellingPriceLabel: string;
  discountLabel: string;
  availableQtyLabel: string;
  originalCostLabel: string;
  originalCostPlaceholder: string;
  allowTradeToggleLabel: string;
  allowTradeToggleDesc: string;
  tradePrefLabel: string;
  tradePrefPlaceholder: string;
  publishBtn: string;
  saveChangesBtn: string;
  publishingText: string;
  yourListingsTitle: string;
  totalCountSuffix: string;
  loadingListings: string;
  noListingsTitle: string;
  noListingsSub: string;
  editBtn: string;
  pauseBtn: string;
  resumeBtn: string;
  markSoldBtn: string;
  deleteBtn: string;

  // Dashboard, Orders & Trades View
  dashSignInTitle: string;
  dashSignInSub: string;
  dashSignInBtn: string;
  dashHeaderTitle: string;
  dashHeaderSub: string;
  tabOverview: string;
  tabOrders: string;
  tabTrades: string;
  tabTransactions: string;
  loadingRecords: string;
  statRevenue: string;
  statRevenueSub: string;
  statSpending: string;
  statSpendingSub: string;
  statProfit: string;
  statProfitSub: string;
  statLoss: string;
  statLossSub: string;
  statSales: string;
  statSalesSub: string;
  statPurchases: string;
  statPurchasesSub: string;
  statCompleted: string;
  statCompletedSub: string;
  statActiveListings: string;
  statActiveListingsSub: string;
  chartTitle: string;
  chartSub: string;
  chartRevLegend: string;
  chartSpendLegend: string;
  profitExplainerTitle: string;
  profitExplainerDesc: string;
  profitFormula: string;
  profitBullet1: string;
  profitBullet2: string;
  profitBullet3: string;
  netBalanceLabel: string;
  allFilter: string;
  buyingFilter: string;
  sellingFilter: string;
  incomingTradesFilter: string;
  outgoingTradesFilter: string;
  noOrdersTitle: string;
  noOrdersSub: string;
  noTradesTitle: string;
  noTradesSub: string;
  buyerLabel: string;
  sellerLabel: string;
  qtyShort: string;
  cashAtMeetupLabel: string;
  physicalCashNote: string;
  confirmOrderBtn: string;
  markCompletedBtn: string;
  cancelOrderBtn: string;
  rateSellerBtn: string;
  ratedBadge: string;
  ratePartnerBtn: string;
  acceptTradeBtn: string;
  declineTradeBtn: string;
  markTradeCompletedBtn: string;
  cancelTradeBtn: string;
  yourOfferLabel: string;
  theirItemLabel: string;
  wantsToTradeLabel: string;
  forYourItemLabel: string;
  rateHandoffTitle: string;
  overallRatingLabel: string;
  punctualityRatingLabel: string;
  accuracyRatingLabel: string;
  ratingCommentPlaceholder: string;
  submitRatingBtn: string;
  searchTxPlaceholder: string;
  salesFilter: string;
  purchasesFilter: string;
  colDate: string;
  colOrderNum: string;
  colDesc: string;
  colType: string;
  colAmount: string;
  colCost: string;
  colFee: string;
  colProfit: string;
  noTransactionsText: string;

  // Profile & Settings
  guestSettingsTitle: string;
  guestSettingsSub: string;
  guestDisplayPrefsTitle: string;
  signInGoogleBtn: string;
  staffAdminConsoleBtn: string;
  verifiedAccountTag: string;
  pendingVerificationTag: string;
  verifyEmailCodeBtn: string;
  switchAccountBtn: string;
  logOutBtn: string;
  restrictionNoticePrefix: string;
  viewAppealBtn: string;
  quickSwitchTitle: string;
  navAccountInfo: string;
  navPreferences: string;
  navSecurity: string;
  navSafety: string;
  navSupport: string;
  navMyRatings: string;
  profileInfoTitle: string;
  profileInfoSub: string;
  studentNameLabel: string;
  verifiedEmailLabel: string;
  gradeLabel: string;
  saveProfileBtn: string;
  savingText: string;
  prefsTitle: string;
  prefsSub: string;
  darkModeLabel: string;
  darkModeDesc: string;
  navyDarkValue: string;
  lightModeValue: string;
  languageLabel: string;
  languageDesc: string;
  notifSectionTitle: string;
  notifOrdersLabel: string;
  notifOrdersDesc: string;
  notifSecurityLabel: string;
  notifSecurityDesc: string;
  privacySectionTitle: string;
  privacyGradeLabel: string;
  privacyGradeDesc: string;
  privacyCampusLabel: string;
  privacyCampusDesc: string;
  enabledText: string;
  disabledText: string;
  myHandoffRatingTitle: string;
  myHandoffRatingSub: string;
  noReviewsYetText: string;
  securityStatusLabel: string;
  verifiedStudentText: string;
  pendingVerificationText: string;
  securityAuthorizedDesc: string;
  securityPendingDesc: string;
  changePasswordTitle: string;
  currentPasswordLabel: string;
  newPasswordLabel: string;
  updatePasswordBtn: string;
  safetyTitle: string;
  safetySub: string;
  currentStandingLabel: string;
  goodStandingText: string;
  modHistoryTitle: string;
  submitAppealTitle: string;
  appealPlaceholder: string;
  sendAppealBtn: string;
  yourAppealsTitle: string;
  supportTitle: string;
  supportSub: string;
  faqMeetupQ: string;
  faqMeetupA: string;
  faqCashQ: string;
  faqCashA: string;
  faqProhibitedQ: string;
  faqProhibitedA: string;
  reportProblemTitle: string;
  reportProblemPlaceholder: string;

  // Auth Modal
  authSignInTitle: string;
  authVerifyTitle: string;
  authSubtitle: string;
  signInGoogleLoading: string;
  googleFirstTimeNote: string;
  googleStudentOnlyNote: string;
  googleSecurityManagedTitle: string;
  googleSecurityManagedDesc: string;
  verifyCodeLabel: string;
  verifyAccountBtn: string;
  resendBtn: string;
  openSandboxInboxBtn: string;
  quickDemoSwitcherTitle: string;
  studentEmailOnlyError: string;
  fullNameLabel: string;
  vinEmailLabel: string;
  passwordLabel: string;
  signingInText: string;
  tabSignIn: string;

  // Admin
  adminTitle: string;
  adminSub: string;
  adminClaimTitle: string;
  adminClaimSub: string;
  adminRestrictedSub: string;
}

export const I18N: Record<LanguageCode, Translations> = {
  en: {
    brand: 'VinMarket',
    navHome: 'Marketplace',
    navSell: 'Sell Item',
    navOrdersTrades: 'Orders & Trades',
    navDashboard: 'Dashboard',
    navAdmin: 'Staff Admin',
    navProfile: 'Settings',
    signIn: 'Sign In',
    signedOutMsg: 'Signed out securely.',
    switchedAccountMsg: 'Switched to',
    footerTagline: 'VinSchool Student Marketplace · Face-to-Face Cash & Trade Community',
    footerSafety: 'Safety & Appeals',
    mobileHome: 'Market',
    mobileSearch: 'Search',
    mobileSell: 'Sell',
    mobileActivity: 'Activity',
    mobileProfile: 'Settings',

    scamDisclaimerTitle: 'Important Notice: Face-to-Face Cash Only · Not Responsible for Scams',
    scamDisclaimerBody:
      'All purchases and item trades take place face-to-face outside using physical paper cash (VND)—there is NO online payment on this website. VinMarket and VinSchool are NOT responsible if you get scammed, lose money, or receive faulty items. Always meet in visible public spots and inspect the item thoroughly before handing over cash.',
    cashOnlyBadge: 'Physical Cash In Person Only · No Online Payment',
    acknowledgeScamRisk:
      'I understand all deals happen face-to-face outside with physical paper money (no online payment), and VinMarket is NOT responsible if I get scammed.',

    verifiedBannerKicker: 'Verified Campus Exchange · @stu.vinschool.edu.vn · Face-to-Face Cash & Trades',
    welcomeTitle: 'Welcome to the VinSchool Marketplace',
    welcomeSub:
      'Buy, sell, and trade items with verified VinSchool students. Meet outside face-to-face with physical cash or swap items directly.',
    browseListings: 'Browse Listings',
    listAnItem: 'List an Item',
    searchPlaceholder: 'Search textbooks, calculators, sports gear, or sellers...',
    sortNewest: 'Newest First',
    sortPopular: 'Most Popular',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    filters: 'Filters',
    conditionLabel: 'Condition',
    allConditions: 'All Conditions',
    campusLabel: 'VinSchool Campus',
    allCampuses: 'All Campuses',
    maxPriceLabel: 'Max Price',
    anyPrice: 'Any Price',
    tradeableOnlyLabel: 'Trade Availability',
    allItemsOption: 'All Listings',
    tradeableOption: 'Open to Item Trades Only',
    resetFilters: 'Reset Filters',
    allCategories: 'All Categories',
    featuredTitle: 'Featured Listings',
    featuredSub: 'Handpicked campus essentials',
    popularTitle: 'Popular on Campus',
    popularSub: 'Most viewed by VinSchool students',
    recentTitle: 'Recently Listed',
    filteredResults: 'Filtered Results',
    itemSingular: 'item',
    itemPlural: 'items',
    noMatchesTitle: 'No matching listings found',
    noMatchesDesc: 'Try adjusting your search keywords, price slider, campus filter, or category.',
    emptyMarketplaceTitle: 'No marketplace listings yet',
    emptyMarketplaceDesc: 'Be the first VinSchool student to list textbooks, electronics, or campus items.',
    catalogErrorTitle: 'Could not load marketplace listings',
    catalogErrorRetryBtn: 'Retry Connection',
    showAllListings: 'Show All Listings',
    availableShort: 'available',
    buyNow: 'Buy / Trade',
    tradeOpenTag: 'Trade Open',
    cashMeetupTag: 'Cash Meetup',
    handoffsLabel: 'handoffs',
    scrollLeft: 'Scroll categories left',
    scrollRight: 'Scroll categories right',

    confirmCashOrderTitle: 'Confirm Face-to-Face Cash Meetup',
    orderPlacedTitle: 'Meetup Order Reserved',
    proposeTradeTitle: 'Propose Item Trade',
    tradeSentTitle: 'Trade Offer Sent',
    reportListingTitle: 'Report Listing',
    listedOn: 'Listed',
    viewsCount: 'views',
    savePercent: 'Save',
    availabilityLabel: 'Availability',
    inStockSuffix: 'in stock',
    deliveryLabel: 'Handoff Option',
    tradeAcceptedLabel: 'Item Trades Accepted',
    tradeCashOnlyLabel: 'Cash Meetup Only',
    tradeLookingFor: 'Seller wants to trade for:',
    handoffReputationTitle: 'Product Handoff & Delivery Rating',
    overallHandoffScore: 'Overall Delivery',
    onTimeHandoff: 'On-Time Meetup',
    itemAccuracy: 'Item As Described',
    recentFeedback: 'Recent Handoff Reviews',
    reviewsCount: 'reviews',
    topHandoffBadge: 'Top Handoff Seller',
    trustedSellerBadge: 'Reliable Handoff',
    newSellerBadge: 'New Trader',
    quantityLabel: 'Quantity',
    yourOwnListing: 'Your Own Listing',
    soldOut: 'Sold Out',
    buyWithCashBtn: 'Buy with Physical Cash',
    proposeTradeBtn: 'Propose Trade',
    verifiedOnlyNote: 'Verified VinSchool students · Physical cash outside',
    reportListingBtn: 'Report Listing',
    meetupSpotLabel: 'Outside Face-to-Face Meetup Spot',
    meetupMethodLabel: 'Handoff Preference',
    meetupNoteLabel: 'Meetup Time & Spot Details (Optional)',
    meetupNotePlaceholder: 'e.g., Outside Main Gate after dismissal at 4:15 PM',
    cashPaymentBoxTitle: 'Physical Paper Cash Only (No Online Payment)',
    cashPaymentBoxDesc:
      'Do NOT send online transfers or e-wallet payments. Bring physical paper VND bills when you meet face-to-face outside and inspect the item first.',
    orderSummaryTitle: 'Face-to-Face Cash Summary',
    itemSubtotalLabel: 'Item Subtotal',
    onlinePaymentFeeLabel: 'Online Payment',
    noOnlinePaymentValue: 'Disabled (0 ₫ — Cash Only)',
    totalCashDueLabel: 'Physical Cash Due Outside',
    confirmCashOrderBtn: 'Reserve Cash Meetup',
    confirmingOrder: 'Reserving...',
    orderSuccessDesc: 'Your face-to-face meetup request has been sent to',
    bringCashReminder: 'Bring this exact amount in physical paper cash when meeting outside:',
    doneBtn: 'Done',

    offerExistingListing: 'My Active Listing',
    offerCustomItem: 'Describe Another Item',
    selectYourListingLabel: 'Select one of your listings to trade',
    noActiveListingsForTrade: 'You have no active listings yet—switch to "Describe Another Item" below.',
    offeredItemNameLabel: 'Item You Are Offering',
    offeredItemNamePlaceholder: 'e.g., Casio fx-580VN X Calculator',
    offeredConditionLabel: 'Your Item Condition',
    offeredNoteLabel: 'Item Details for Partner (Optional)',
    offeredNotePlaceholder: 'Condition details, included accessories, or why it is a fair swap...',
    cashAdjustmentLabel: 'Optional Cash Top-Up (Physical Paper VND)',
    cashAdjustmentHint: 'Positive = you add paper cash at meetup · 0 = even swap · Negative = they add cash',
    evenSwapLabel: 'Even Item Swap (0 ₫)',
    youAddCashLabel: 'You add paper cash:',
    theyAddCashLabel: 'Partner adds paper cash:',
    sendTradeProposalBtn: 'Send Trade Proposal',
    sendingTrade: 'Sending Offer...',
    tradeSuccessDesc: 'Your trade offer has been sent! Meet face-to-face outside to inspect both items before completing the swap.',

    reportHeading: 'Report Suspicious or Unsafe Listing',
    reportSub: 'Reports are reviewed by VinSchool moderators to keep the campus board safe.',
    reportReasonLabel: 'Reason',
    reportDetailsLabel: 'Details',
    reportDetailsPlaceholder: 'Describe what seems wrong, fake, or unsafe about this listing...',
    submitReportBtn: 'Submit Safety Report',
    submitting: 'Submitting...',
    cancelBtn: 'Cancel',

    sellSignInTitle: 'Sell or Trade on VinMarket',
    sellSignInSub:
      'Sign in with your verified @stu.vinschool.edu.vn account to list textbooks, electronics, clothing, or tradeable items.',
    sellSignInBtn: 'Sign In to Start Selling',
    sellHeaderNew: 'Sell or List Item for Trade',
    sellHeaderEdit: 'Edit Listing',
    sellHeaderSub:
      'Set your cash price, quantity, and whether you accept item trades. All payments are physical paper cash face-to-face outside.',
    cancelEditBtn: 'Cancel Editing',
    verifyReqTitle: 'Student Email Verification Required',
    verifyReqSub: 'Verify your @stu.vinschool.edu.vn account before publishing items on the marketplace.',
    verifyNowBtn: 'Verify Email Now',
    productNameLabel: 'Product Name',
    productNamePlaceholder: 'e.g., Cambridge Physics IGCSE Coursebook (4th Ed)',
    descriptionLabel: 'Description',
    descriptionPlaceholder: 'Describe condition, edition, included accessories, and best face-to-face meetup times outside...',
    imagesLabel: 'Product Image (Auto-resized max 800px, JPEG under 700 KB)',
    uploadingText: 'Compressing...',
    addPhotoText: 'Add Photo',
    imageRequiredError: 'Please select a product image before publishing.',
    imageFormatError: 'Only PNG, JPEG, WebP, or GIF images are allowed.',
    imageSizeError: 'Image is too large (must compress under 700 KB).',
    categoryLabel: 'Category',
    sellingPriceLabel: 'Cash Price (VND)',
    discountLabel: 'Discount (%)',
    availableQtyLabel: 'Available Quantity',
    originalCostLabel: 'Original Cost (Optional, Private)',
    originalCostPlaceholder: 'For profit/loss tracking',
    allowTradeToggleLabel: 'Accept Item Trade Offers',
    allowTradeToggleDesc: 'Allow other students to propose swapping their items (with optional cash difference)',
    tradePrefLabel: 'What Items Would You Trade For? (Optional)',
    tradePrefPlaceholder: 'e.g., Grade 12 Chemistry books, badminton shuttlecocks, or stationery',
    publishBtn: 'Publish to Marketplace',
    saveChangesBtn: 'Save Listing Changes',
    publishingText: 'Publishing...',
    yourListingsTitle: 'Your Listings',
    totalCountSuffix: 'total',
    loadingListings: 'Loading your listings...',
    noListingsTitle: 'No items listed yet',
    noListingsSub: 'Publish your first item on the left to sell for cash or trade with classmates.',
    editBtn: 'Edit',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    markSoldBtn: 'Mark Sold',
    deleteBtn: 'Delete',

    dashSignInTitle: 'Student Dashboard, Orders & Trades',
    dashSignInSub:
      'Sign in with your VinSchool account to track cash sales, purchases, item trades, profit/loss, and ratings.',
    dashSignInBtn: 'Sign In to View Activity',
    dashHeaderTitle: 'Orders, Trades & Finance',
    dashHeaderSub:
      'Manage face-to-face cash orders, item trade proposals, handoff ratings, and your personal profit/loss.',
    tabOverview: 'Financial Overview',
    tabOrders: 'Cash Orders',
    tabTrades: 'Item Trades',
    tabTransactions: 'Transaction History',
    loadingRecords: 'Loading activity records...',
    statRevenue: 'Total Cash Revenue',
    statRevenueSub: 'completed sale(s)',
    statSpending: 'Total Cash Spent',
    statSpendingSub: 'completed purchase(s)',
    statProfit: 'Estimated Profit',
    statProfitSub: 'From items sold above cost',
    statLoss: 'Estimated Loss',
    statLossSub: 'When sold below original cost',
    statSales: 'Total Sales',
    statSalesSub: 'Cash orders sold',
    statPurchases: 'Total Purchases',
    statPurchasesSub: 'Cash orders bought',
    statCompleted: 'Completed Orders',
    statCompletedSub: 'Finished face-to-face handoffs',
    statActiveListings: 'Active Listings',
    statActiveListingsSub: 'Currently available',
    chartTitle: '7-Day Cash Revenue vs Spending',
    chartSub: 'Daily completed face-to-face transaction totals in VND',
    chartRevLegend: 'Cash Revenue',
    chartSpendLegend: 'Cash Spent',
    profitExplainerTitle: 'How Your Profit Works',
    profitExplainerDesc:
      'All payments happen face-to-face with physical cash (0 ₫ online fee). VinMarket calculates your net profit or loss:',
    profitFormula: 'Profit = Selling Cash − Original Item Cost − Fees',
    profitBullet1: 'Physical cash face-to-face meetups carry 0 ₫ online payment fee.',
    profitBullet2: 'Enter your original item cost when listing to see real profit or loss.',
    profitBullet3: 'Mark orders completed only after inspecting items and handing over cash.',
    netBalanceLabel: 'Net Trading Balance',
    allFilter: 'All',
    buyingFilter: 'Buying',
    sellingFilter: 'Selling',
    incomingTradesFilter: 'Incoming Offers',
    outgoingTradesFilter: 'My Sent Offers',
    noOrdersTitle: 'No cash orders in this category',
    noOrdersSub: 'Face-to-face cash orders you reserve or receive will appear here.',
    noTradesTitle: 'No trade proposals here yet',
    noTradesSub: 'Propose an item trade on any trade-enabled listing to swap items with classmates.',
    buyerLabel: 'Buyer',
    sellerLabel: 'Seller',
    qtyShort: 'Qty',
    cashAtMeetupLabel: 'Physical Cash at Meetup',
    physicalCashNote: 'Pay physical paper cash face-to-face outside',
    confirmOrderBtn: 'Confirm Meetup',
    markCompletedBtn: 'Mark Handoff Completed',
    cancelOrderBtn: 'Cancel Order',
    rateSellerBtn: 'Rate Seller Handoff',
    ratedBadge: 'Rated',
    ratePartnerBtn: 'Rate Partner Handoff',
    acceptTradeBtn: 'Accept Trade',
    declineTradeBtn: 'Decline',
    markTradeCompletedBtn: 'Complete Swap',
    cancelTradeBtn: 'Cancel Offer',
    yourOfferLabel: 'Offered Item',
    theirItemLabel: 'Requested Item',
    wantsToTradeLabel: 'Proposed by',
    forYourItemLabel: 'Recipient',
    rateHandoffTitle: 'Rate How Good They Were at Giving the Product',
    overallRatingLabel: 'Overall Handoff Score',
    punctualityRatingLabel: 'On-Time & Friendly Meetup',
    accuracyRatingLabel: 'Item Matched Description',
    ratingCommentPlaceholder: 'How smoothly did they hand over the item? Was it in the promised condition?',
    submitRatingBtn: 'Submit Handoff Rating',
    searchTxPlaceholder: 'Search order number or item...',
    salesFilter: 'Sales',
    purchasesFilter: 'Purchases',
    colDate: 'Date',
    colOrderNum: 'Order #',
    colDesc: 'Description',
    colType: 'Type',
    colAmount: 'Cash Amount',
    colCost: 'Item Cost',
    colFee: 'Fee',
    colProfit: 'Net Profit / Impact',
    noTransactionsText: 'No completed transactions recorded yet.',

    guestSettingsTitle: 'VinSchool Account & Settings',
    guestSettingsSub:
      'Adjust language (English / Tiếng Việt) and display theme anytime, or sign in with your @stu.vinschool.edu.vn student account.',
    guestDisplayPrefsTitle: 'Language & Display Settings',
    signInGoogleBtn: 'Sign In with Google',
    staffAdminConsoleBtn: 'Staff Admin Console',
    verifiedAccountTag: 'Verified Account',
    pendingVerificationTag: 'Verification Pending',
    verifyEmailCodeBtn: 'Verify Email Code',
    switchAccountBtn: 'Switch Account',
    logOutBtn: 'Log Out',
    restrictionNoticePrefix: 'Account Restriction',
    viewAppealBtn: 'View Moderation Details & Submit Appeal',
    quickSwitchTitle: 'Signed-In Accounts (Quick Switch)',
    navAccountInfo: 'Account Information',
    navPreferences: 'Language, Notifications & Theme',
    navMyRatings: 'My Product Handoff Rating',
    navSecurity: 'Password & Verification',
    navSafety: 'Safety Standing & Appeals',
    navSupport: 'Help, Cash Rules & Report',
    profileInfoTitle: 'Profile Information',
    profileInfoSub: 'Keep your VinSchool campus and grade details updated for smooth face-to-face handoffs.',
    studentNameLabel: 'Student Name',
    verifiedEmailLabel: 'Verified VinSchool Email',
    gradeLabel: 'Grade',
    saveProfileBtn: 'Save Profile Changes',
    savingText: 'Saving...',
    prefsTitle: 'Language, Appearance, Notifications & Privacy',
    prefsSub: 'Switch between English and Vietnamese across the entire website and manage your privacy.',
    darkModeLabel: 'Navy Dark Mode',
    darkModeDesc: 'Switch between signature Navy Dark and clean Light surfaces',
    navyDarkValue: 'Navy Dark',
    lightModeValue: 'Light',
    languageLabel: 'Website Language / Ngôn ngữ',
    languageDesc: 'Translate the entire marketplace between English and Tiếng Việt',
    notifSectionTitle: 'Notification Settings',
    notifOrdersLabel: 'Order, Trade & Meetup Updates',
    notifOrdersDesc: 'Alerts when a student sends a trade offer or confirms a meetup',
    notifSecurityLabel: 'Security & Verification Alerts',
    notifSecurityDesc: 'Sign-in notices and account verification reminders',
    privacySectionTitle: 'Privacy Settings',
    privacyGradeLabel: 'Show My Grade Level on Listings',
    privacyGradeDesc: 'Display your grade next to your name on product cards',
    privacyCampusLabel: 'Show My Campus Name on Profile',
    privacyCampusDesc: 'Help classmates nearby find items at your VinSchool campus',
    enabledText: 'Enabled',
    disabledText: 'Disabled',
    myHandoffRatingTitle: 'Your Product Handoff Rating',
    myHandoffRatingSub: 'Shows fellow VinSchool students how reliable and honest you are when giving items.',
    noReviewsYetText: 'Complete cash orders or trades to start receiving product handoff ratings from classmates.',
    securityStatusLabel: 'Verification Status',
    verifiedStudentText: 'Verified VinSchool Student',
    pendingVerificationText: 'Pending Verification',
    securityAuthorizedDesc: 'You are authorized to buy with cash, sell, and trade items.',
    securityPendingDesc: 'Verify your @stu.vinschool.edu.vn email to unlock buying, selling, and trading.',
    changePasswordTitle: 'Change Password',
    currentPasswordLabel: 'Current Password',
    newPasswordLabel: 'New Password (8+ characters)',
    updatePasswordBtn: 'Update Password',
    safetyTitle: 'Safety Standing & Appeals',
    safetySub: 'VinMarket uses graduated safety rules to keep campus trading fair and respectful.',
    currentStandingLabel: 'Current Standing',
    goodStandingText: 'Good Standing (No Restrictions)',
    modHistoryTitle: 'Moderation History',
    submitAppealTitle: 'Submit an Appeal',
    appealPlaceholder: 'Explain why you believe this warning or restriction should be reviewed...',
    sendAppealBtn: 'Send Appeal to VinSchool Staff',
    yourAppealsTitle: 'Your Submitted Appeals',
    supportTitle: 'Help, Face-to-Face Cash Rules & Report',
    supportSub: 'Read our campus meetup rules and scam disclaimer carefully before trading.',
    faqMeetupQ: 'How do payments and item handoffs work?',
    faqMeetupA:
      'All purchases and trades happen face-to-face outside in public areas (e.g., School Main Gate, Courtyard, or Library) using physical paper cash (VND) or direct item swaps. Online payments are NOT supported.',
    faqCashQ: 'Is VinMarket responsible if someone scams me?',
    faqCashA:
      'No. VinMarket and VinSchool are NOT responsible if you get scammed, lose physical cash, or accept a defective item. Always inspect items carefully in person before handing over money or your trade item.',
    faqProhibitedQ: 'What items are prohibited?',
    faqProhibitedA:
      'Dangerous objects, weapons, vapes, alcohol, exam leaks, or off-platform financial scams are strictly prohibited and trigger automatic suspension.',
    reportProblemTitle: 'Report a Problem or Scam Attempt',
    reportProblemPlaceholder: 'Describe the issue clearly so our campus team can assist...',

    authSignInTitle: 'Sign In with Google',
    authVerifyTitle: 'Verify Student Email',
    authSubtitle: 'Exclusive to @stu.vinschool.edu.vn Google accounts · No registration required',
    signInGoogleLoading: 'Connecting to Google...',
    googleFirstTimeNote: 'Optional for first-time Google Sign-In: pick your VinSchool campus & grade before continuing.',
    googleStudentOnlyNote: 'Only verified @stu.vinschool.edu.vn Google accounts can sign in. No manual registration needed.',
    googleSecurityManagedTitle: 'Google Account Sign-In Active',
    googleSecurityManagedDesc:
      'Your student account uses Google Sign-In (@stu.vinschool.edu.vn). Password and 2-Step Verification are managed directly in your Google Account.',
    verifyCodeLabel: '6-Digit Code',
    verifyAccountBtn: 'Verify Account',
    resendBtn: 'Resend',
    openSandboxInboxBtn: 'Open Campus Mail Sandbox Inbox',
    quickDemoSwitcherTitle: 'Quick Student Account Switcher (Community Preview)',
    studentEmailOnlyError: 'Only @stu.vinschool.edu.vn student Google accounts are allowed.',
    fullNameLabel: 'Full Name',
    vinEmailLabel: 'VinSchool Email',
    passwordLabel: 'Password',
    signingInText: 'Signing In...',
    tabSignIn: 'Sign In',

    adminTitle: 'VinSchool Staff Administration',
    adminSub: 'Monitor student safety, verify accounts, review reports & appeals, and govern marketplace categories.',
    adminClaimTitle: 'Claim Staff Administrator Account',
    adminClaimSub: 'First-run setup: create the primary authorized staff moderator account.',
    adminRestrictedSub: 'Restricted to authorized VinSchool staff moderators.',
  },
  vi: {
    brand: 'VinMarket',
    navHome: 'Chợ Học Sinh',
    navSell: 'Đăng Bán',
    navOrdersTrades: 'Đơn & Đổi Đồ',
    navDashboard: 'Tài Chính',
    navAdmin: 'Quản Trị',
    navProfile: 'Cài Đặt',
    signIn: 'Đăng Nhập',
    signedOutMsg: 'Đã đăng xuất an toàn.',
    switchedAccountMsg: 'Đã chuyển sang tài khoản',
    footerTagline: 'Chợ Học Sinh VinSchool · Trao Đổi & Giao Tiền Mặt Trực Tiếp',
    footerSafety: 'An Toàn & Khiếu Nại',
    mobileHome: 'Chợ',
    mobileSearch: 'Tìm Kiếm',
    mobileSell: 'Đăng Bán',
    mobileActivity: 'Hoạt Động',
    mobileProfile: 'Cài Đặt',

    scamDisclaimerTitle: 'Lưu Ý Quan Trọng: Chỉ Giao Dịch Tiền Mặt Trực Tiếp · Không Chịu Trách Nhiệm Lừa Đảo',
    scamDisclaimerBody:
      'Mọi hoạt động mua bán và trao đổi đồ đều diễn ra gặp mặt trực tiếp ngoài đời thực bằng tiền giấy (tiền mặt VNĐ) — website KHÔNG hỗ trợ thanh toán online. VinMarket và nhà trường KHÔNG chịu trách nhiệm nếu bạn bị lừa đảo, mất tiền hoặc nhận hàng lỗi. Hãy luôn gặp ở nơi đông người và kiểm tra kỹ món đồ trước khi đưa tiền mặt.',
    cashOnlyBadge: 'Chỉ Tiền Mặt Trực Tiếp · Không Thanh Toán Online',
    acknowledgeScamRisk:
      'Tôi hiểu mọi giao dịch đều gặp mặt trực tiếp ngoài đời thực bằng tiền mặt (không chuyển khoản/thanh toán online) và VinMarket KHÔNG chịu trách nhiệm nếu tôi bị lừa đảo.',

    verifiedBannerKicker: 'Cộng Đồng Học Sinh VinSchool · @stu.vinschool.edu.vn · Tiền Mặt & Trao Đổi Trực Tiếp',
    welcomeTitle: 'Chào mừng đến với VinSchool Marketplace',
    welcomeSub:
      'Mua bán và trao đổi đồ dùng với học sinh VinSchool đã xác thực. Gặp mặt trực tiếp ngoài đời thực, trả bằng tiền giấy hoặc đổi đồ ngang giá.',
    browseListings: 'Xem Sản Phẩm',
    listAnItem: 'Đăng Bán / Đổi Đồ',
    searchPlaceholder: 'Tìm sách giáo khoa, máy tính, đồ thể thao hoặc người bán...',
    sortNewest: 'Mới Nhất',
    sortPopular: 'Xem Nhiều Nhất',
    sortPriceAsc: 'Giá: Thấp đến Cao',
    sortPriceDesc: 'Giá: Cao đến Thấp',
    filters: 'Bộ Lọc',
    conditionLabel: 'Tình Trạng',
    allConditions: 'Tất Cả Tình Trạng',
    campusLabel: 'Cơ Sở VinSchool',
    allCampuses: 'Tất Cả Cơ Sở',
    maxPriceLabel: 'Giá Tối Đa',
    anyPrice: 'Mọi Mức Giá',
    tradeableOnlyLabel: 'Tùy Chọn Trao Đổi',
    allItemsOption: 'Tất Cả Sản Phẩm',
    tradeableOption: 'Chỉ Hiện Đồ Nhận Trao Đổi',
    resetFilters: 'Đặt Lại Bộ Lọc',
    allCategories: 'Tất Cả Danh Mục',
    featuredTitle: 'Sản Phẩm Nổi Bật',
    featuredSub: 'Đồ dùng học tập được chọn lọc',
    popularTitle: 'Được Quan Tâm Nhiều',
    popularSub: 'Học sinh VinSchool xem nhiều nhất',
    recentTitle: 'Mới Đăng Gần Đây',
    filteredResults: 'Kết Quả Lọc',
    itemSingular: 'sản phẩm',
    itemPlural: 'sản phẩm',
    noMatchesTitle: 'Không tìm thấy sản phẩm phù hợp',
    noMatchesDesc: 'Hãy thử đổi từ khóa tìm kiếm, thanh trượt mức giá, cơ sở hoặc danh mục.',
    emptyMarketplaceTitle: 'Chưa có sản phẩm nào được đăng bán',
    emptyMarketplaceDesc: 'Hãy là học sinh VinSchool đầu tiên đăng bán hoặc trao đổi đồ dùng học tập.',
    catalogErrorTitle: 'Không thể tải danh sách sản phẩm',
    catalogErrorRetryBtn: 'Thử Kết Nối Lại',
    showAllListings: 'Hiện Tất Cả Sản Phẩm',
    availableShort: 'còn lại',
    buyNow: 'Mua / Đổi Đồ',
    tradeOpenTag: 'Nhận Đổi Đồ',
    cashMeetupTag: 'Tiền Mặt Trực Tiếp',
    handoffsLabel: 'lượt giao',
    scrollLeft: 'Cuộn danh mục sang trái',
    scrollRight: 'Cuộn danh mục sang phải',

    confirmCashOrderTitle: 'Xác Nhận Hẹn Gặp Trả Tiền Mặt',
    orderPlacedTitle: 'Đã Đặt Lịch Hẹn Mua',
    proposeTradeTitle: 'Đề Xuất Trao Đổi Đồ',
    tradeSentTitle: 'Đã Gửi Đề Xuất Đổi Đồ',
    reportListingTitle: 'Báo Cáo Tin Đăng',
    listedOn: 'Đăng ngày',
    viewsCount: 'lượt xem',
    savePercent: 'Giảm',
    availabilityLabel: 'Số Lượng Còn',
    inStockSuffix: 'sản phẩm',
    deliveryLabel: 'Hình Thức Gặp Mặt',
    tradeAcceptedLabel: 'Có Nhận Trao Đổi Đồ',
    tradeCashOnlyLabel: 'Chỉ Bán Tiền Mặt',
    tradeLookingFor: 'Người bán muốn đổi lấy:',
    handoffReputationTitle: 'Đánh Giá Uy Tín Giao Hàng & Sản Phẩm',
    overallHandoffScore: 'Điểm Giao Đồ',
    onTimeHandoff: 'Đúng Giờ Hẹn',
    itemAccuracy: 'Đúng Mô Tả',
    recentFeedback: 'Nhận Xét Giao Đồ Gần Đây',
    reviewsCount: 'đánh giá',
    topHandoffBadge: 'Giao Hàng Xuất Sắc',
    trustedSellerBadge: 'Giao Đồ Uy Tín',
    newSellerBadge: 'Thành Viên Mới',
    quantityLabel: 'Số Lượng',
    yourOwnListing: 'Tin Đăng Của Bạn',
    soldOut: 'Đã Hết Hàng',
    buyWithCashBtn: 'Mua Bằng Tiền Mặt',
    proposeTradeBtn: 'Đề Xuất Đổi Đồ',
    verifiedOnlyNote: 'Học sinh VinSchool đã xác thực · Trả tiền mặt trực tiếp',
    reportListingBtn: 'Báo Cáo Vi Phạm',
    meetupSpotLabel: 'Địa Điểm Gặp Mặt Ngoài Đời Thực',
    meetupMethodLabel: 'Cách Thức Giao Nhận',
    meetupNoteLabel: 'Thời Gian & Ghi Chú Điểm Hẹn (Tùy Chọn)',
    meetupNotePlaceholder: 'VD: Gặp ngoài cổng chính lúc 16:15 sau giờ tan học',
    cashPaymentBoxTitle: 'Chỉ Thanh Toán Tiền Giấy Trực Tiếp (Không Thanh Toán Online)',
    cashPaymentBoxDesc:
      'KHÔNG chuyển khoản hay thanh toán ví điện tử trước. Hãy mang tiền giấy (VNĐ) khi gặp mặt trực tiếp bên ngoài và kiểm tra kỹ món đồ trước khi đưa tiền.',
    orderSummaryTitle: 'Tóm Tắt Giao Dịch Tiền Mặt',
    itemSubtotalLabel: 'Tiền Sản Phẩm',
    onlinePaymentFeeLabel: 'Thanh Toán Online',
    noOnlinePaymentValue: 'Không có (0 ₫ — Chỉ tiền mặt)',
    totalCashDueLabel: 'Tiền Mặt Cần Mang Khi Gặp',
    confirmCashOrderBtn: 'Xác Nhận Lịch Hẹn Tiền Mặt',
    confirmingOrder: 'Đang đặt lịch...',
    orderSuccessDesc: 'Yêu cầu gặp mặt mua hàng trực tiếp đã được gửi tới',
    bringCashReminder: 'Hãy chuẩn bị đúng số tiền giấy này khi gặp trực tiếp bên ngoài:',
    doneBtn: 'Hoàn Tất',

    offerExistingListing: 'Chọn Đồ Đang Đăng Bán',
    offerCustomItem: 'Mô Tả Món Đồ Khác',
    selectYourListingLabel: 'Chọn 1 sản phẩm của bạn để đem đổi',
    noActiveListingsForTrade: 'Bạn chưa có sản phẩm nào đang đăng — hãy chọn "Mô Tả Món Đồ Khác" bên dưới.',
    offeredItemNameLabel: 'Tên Món Đồ Bạn Muốn Đổi',
    offeredItemNamePlaceholder: 'VD: Máy tính Casio fx-580VN X',
    offeredConditionLabel: 'Tình Trạng Đồ Của Bạn',
    offeredNoteLabel: 'Mô Tả Thêm Cho Đối Tác (Tùy Chọn)',
    offeredNotePlaceholder: 'Tình trạng thực tế, phụ kiện đi kèm hoặc lý do đổi ngang...',
    cashAdjustmentLabel: 'Bù Thêm Tiền Mặt Nếu Cần (Tiền Giấy VNĐ)',
    cashAdjustmentHint: 'Số dương = bạn bù thêm tiền mặt · 0 = đổi ngang · Số âm = đối tác bù thêm tiền cho bạn',
    evenSwapLabel: 'Đổi Ngang Không Bù Tiền (0 ₫)',
    youAddCashLabel: 'Bạn bù thêm tiền mặt:',
    theyAddCashLabel: 'Đối tác bù thêm tiền mặt:',
    sendTradeProposalBtn: 'Gửi Đề Xuất Trao Đổi',
    sendingTrade: 'Đang gửi...',
    tradeSuccessDesc: 'Đã gửi đề xuất đổi đồ! Hai bạn hãy hẹn gặp trực tiếp bên ngoài để kiểm tra kỹ cả hai món đồ trước khi hoàn tất.',

    reportHeading: 'Báo Cáo Tin Đăng Đáng Ngờ Hoặc Nguy Hiểm',
    reportSub: 'Báo cáo sẽ được kiểm duyệt viên nhà trường xem xét để giữ an toàn cộng đồng.',
    reportReasonLabel: 'Lý Do',
    reportDetailsLabel: 'Chi Tiết',
    reportDetailsPlaceholder: 'Mô tả dấu hiệu lừa đảo, không an toàn hoặc sai quy định...',
    submitReportBtn: 'Gửi Báo Cáo An Toàn',
    submitting: 'Đang gửi...',
    cancelBtn: 'Hủy',

    sellSignInTitle: 'Đăng Bán Hoặc Đổi Đồ Trên VinMarket',
    sellSignInSub:
      'Đăng nhập bằng tài khoản @stu.vinschool.edu.vn đã xác thực để đăng bán sách, đồ điện tử, đồng phục hoặc trao đổi đồ.',
    sellSignInBtn: 'Đăng Nhập Để Bắt Đầu',
    sellHeaderNew: 'Đăng Bán Hoặc Trao Đổi Sản Phẩm',
    sellHeaderEdit: 'Chỉnh Sửa Tin Đăng',
    sellHeaderSub:
      'Tự đặt giá tiền mặt, số lượng và cho phép đổi đồ nếu muốn. Mọi thanh toán đều dùng tiền giấy gặp mặt trực tiếp ngoài đời thực.',
    cancelEditBtn: 'Hủy Chỉnh Sửa',
    verifyReqTitle: 'Cần Xác Thực Email Học Sinh',
    verifyReqSub: 'Hãy xác thực email @stu.vinschool.edu.vn trước khi đăng bán hoặc trao đổi.',
    verifyNowBtn: 'Xác Thực Ngay',
    productNameLabel: 'Tên Sản Phẩm',
    productNamePlaceholder: 'VD: Sách Cambridge Physics IGCSE (Bản 4)',
    descriptionLabel: 'Mô Tả Chi Tiết',
    descriptionPlaceholder: 'Mô tả tình trạng, phiên bản, phụ kiện kèm theo và thời gian hẹn gặp trực tiếp bên ngoài...',
    imagesLabel: 'Hình Ảnh Sản Phẩm (Tự động nén tối đa 800px, dưới 700 KB)',
    uploadingText: 'Đang nén ảnh...',
    addPhotoText: 'Chọn Ảnh',
    imageRequiredError: 'Vui lòng chọn 1 ảnh sản phẩm trước khi đăng.',
    imageFormatError: 'Chỉ hỗ trợ ảnh định dạng PNG, JPEG, WebP hoặc GIF.',
    imageSizeError: 'Ảnh quá lớn (sau khi nén phải nhỏ hơn 700 KB).',
    categoryLabel: 'Danh Mục',
    sellingPriceLabel: 'Giá Tiền Mặt (VNĐ)',
    discountLabel: 'Giảm Giá (%)',
    availableQtyLabel: 'Số Lượng Hiện Có',
    originalCostLabel: 'Giá Gốc Đã Mua (Tùy Chọn, Riêng Tư)',
    originalCostPlaceholder: 'Để tính lãi / lỗ tự động',
    allowTradeToggleLabel: 'Cho Phép Đề Xuất Trao Đổi Đồ',
    allowTradeToggleDesc: 'Cho phép học sinh khác đề nghị đổi món đồ của họ (có thể kèm tiền mặt chênh lệch)',
    tradePrefLabel: 'Bạn Muốn Đổi Lấy Món Gì? (Tùy Chọn)',
    tradePrefPlaceholder: 'VD: Sách Sinh học/Hóa học lớp 12, cầu lông hoặc đồ văn phòng phẩm',
    publishBtn: 'Đăng Lên Chợ Học Sinh',
    saveChangesBtn: 'Lưu Thay Đổi',
    publishingText: 'Đang đăng...',
    yourListingsTitle: 'Tin Đăng Của Bạn',
    totalCountSuffix: 'tin',
    loadingListings: 'Đang tải danh sách tin...',
    noListingsTitle: 'Bạn chưa đăng sản phẩm nào',
    noListingsSub: 'Hãy điền biểu mẫu bên trái để bán lấy tiền mặt hoặc trao đổi với bạn học.',
    editBtn: 'Sửa',
    pauseBtn: 'Tạm Ẩn',
    resumeBtn: 'Hiện Lại',
    markSoldBtn: 'Đánh Dấu Đã Bán',
    deleteBtn: 'Xóa',

    dashSignInTitle: 'Tài Chính, Đơn Hàng & Trao Đổi',
    dashSignInSub:
      'Đăng nhập tài khoản VinSchool để theo dõi doanh thu tiền mặt, chi tiêu, trao đổi đồ, lãi/lỗ và điểm đánh giá.',
    dashSignInBtn: 'Đăng Nhập Để Xem Hoạt Động',
    dashHeaderTitle: 'Đơn Hàng, Đổi Đồ & Tài Chính',
    dashHeaderSub:
      'Quản lý đơn gặp mặt tiền mặt, đề xuất trao đổi đồ, đánh giá uy tín giao đồ và lãi/lỗ cá nhân.',
    tabOverview: 'Tổng Quan Tài Chính',
    tabOrders: 'Đơn Tiền Mặt',
    tabTrades: 'Trao Đổi Đồ',
    tabTransactions: 'Lịch Sử Giao Dịch',
    loadingRecords: 'Đang tải dữ liệu hoạt động...',
    statRevenue: 'Tổng Tiền Bán Thu Về',
    statRevenueSub: 'đơn đã giao xong',
    statSpending: 'Tổng Tiền Mặt Đã Chi',
    statSpendingSub: 'đơn đã mua xong',
    statProfit: 'Lợi Nhuận Ước Tính',
    statProfitSub: 'Từ các món bán cao hơn giá gốc',
    statLoss: 'Khoản Lỗ Ước Tính',
    statLossSub: 'Khi bán lại thấp hơn giá gốc',
    statSales: 'Số Lần Bán',
    statSalesSub: 'Đơn tiền mặt đã bán',
    statPurchases: 'Số Lần Mua',
    statPurchasesSub: 'Đơn tiền mặt đã mua',
    statCompleted: 'Đơn Hoàn Tất',
    statCompletedSub: 'Đã giao nhận trực tiếp',
    statActiveListings: 'Tin Đang Mở Bán',
    statActiveListingsSub: 'Hiện vẫn còn hàng',
    chartTitle: 'Thu & Chi Tiền Mặt 7 Ngày Qua',
    chartSub: 'Tổng giá trị giao dịch trực tiếp theo ngày (VNĐ)',
    chartRevLegend: 'Tiền Thu',
    chartSpendLegend: 'Tiền Chi',
    profitExplainerTitle: 'Cách Tính Lãi / Lỗ Của Bạn',
    profitExplainerDesc:
      'Giao dịch trực tiếp bằng tiền mặt có phí online là 0 ₫. VinMarket tính lãi/lỗ thực tế của bạn theo công thức:',
    profitFormula: 'Lợi Nhuận = Tiền Bán − Giá Gốc Món Đồ − Phí (0 ₫)',
    profitBullet1: 'Gặp mặt giao tiền giấy trực tiếp hoàn toàn không mất phí thanh toán online.',
    profitBullet2: 'Nhập giá gốc lúc đăng bán để theo dõi chính xác lãi hay lỗ.',
    profitBullet3: 'Chỉ bấm Hoàn Tất sau khi đã kiểm tra hàng và giao nhận tiền mặt xong.',
    netBalanceLabel: 'Chênh Lệch Ròng',
    allFilter: 'Tất Cả',
    buyingFilter: 'Đang Mua',
    sellingFilter: 'Đang Bán',
    incomingTradesFilter: 'Lời Mời Nhận Được',
    outgoingTradesFilter: 'Đề Xuất Đã Gửi',
    noOrdersTitle: 'Chưa có đơn hàng nào ở mục này',
    noOrdersSub: 'Các đơn hẹn gặp trả tiền mặt bạn đặt hoặc nhận được sẽ hiện tại đây.',
    noTradesTitle: 'Chưa có đề xuất trao đổi đồ nào',
    noTradesSub: 'Hãy bấm "Đề Xuất Đổi Đồ" trên bất kỳ sản phẩm nào cho phép trao đổi.',
    buyerLabel: 'Người Mua',
    sellerLabel: 'Người Bán',
    qtyShort: 'SL',
    cashAtMeetupLabel: 'Tiền Mặt Khi Gặp',
    physicalCashNote: 'Thanh toán tiền giấy trực tiếp bên ngoài',
    confirmOrderBtn: 'Xác Nhận Lịch Hẹn',
    markCompletedBtn: 'Đã Giao Nhận Xong',
    cancelOrderBtn: 'Hủy Đơn',
    rateSellerBtn: 'Đánh Giá Người Giao Đồ',
    ratedBadge: 'Đã Đánh Giá',
    ratePartnerBtn: 'Đánh Giá Đối Tác Đổi Đồ',
    acceptTradeBtn: 'Chấp Nhận Đổi',
    declineTradeBtn: 'Từ Chối',
    markTradeCompletedBtn: 'Hoàn Tất Trao Đổi',
    cancelTradeBtn: 'Hủy Đề Xuất',
    yourOfferLabel: 'Món Đồ Đưa Ra Đổi',
    theirItemLabel: 'Món Đồ Muốn Nhận',
    wantsToTradeLabel: 'Người đề xuất',
    forYourItemLabel: 'Chủ sản phẩm',
    rateHandoffTitle: 'Đánh Giá Mức Độ Uy Tín Khi Giao Sản Phẩm',
    overallRatingLabel: 'Đánh Giá Chung',
    punctualityRatingLabel: 'Đúng Giờ & Thái Độ Gặp Mặt',
    accuracyRatingLabel: 'Sản Phẩm Đúng Như Mô Tả',
    ratingCommentPlaceholder: 'Bạn thấy người này giao đồ có đúng hẹn, thân thiện và đúng chất lượng không?',
    submitRatingBtn: 'Gửi Đánh Giá Giao Đồ',
    searchTxPlaceholder: 'Tìm mã đơn hoặc tên sản phẩm...',
    salesFilter: 'Tiền Thu',
    purchasesFilter: 'Tiền Chi',
    colDate: 'Ngày',
    colOrderNum: 'Mã Đơn',
    colDesc: 'Nội Dung',
    colType: 'Loại',
    colAmount: 'Số Tiền',
    colCost: 'Giá Gốc',
    colFee: 'Phí',
    colProfit: 'Lãi / Tác Động Ròng',
    noTransactionsText: 'Chưa có giao dịch hoàn tất nào được ghi nhận.',

    guestSettingsTitle: 'Tài Khoản & Cài Đặt VinSchool',
    guestSettingsSub:
      'Bạn có thể đổi ngôn ngữ (Tiếng Việt / English) và giao diện sáng/tối ngay tại đây hoặc đăng nhập tài khoản @stu.vinschool.edu.vn.',
    guestDisplayPrefsTitle: 'Cài Đặt Ngôn Ngữ & Giao Diện',
    signInGoogleBtn: 'Đăng Nhập Bằng Google',
    staffAdminConsoleBtn: 'Cổng Quản Trị Nhà Trường',
    verifiedAccountTag: 'Đã Xác Thực',
    pendingVerificationTag: 'Chờ Xác Thực',
    verifyEmailCodeBtn: 'Nhập Mã Xác Thực',
    switchAccountBtn: 'Đổi Tài Khoản',
    logOutBtn: 'Đăng Xuất',
    restrictionNoticePrefix: 'Hạn Chế Tài Khoản',
    viewAppealBtn: 'Xem Chi Tiết & Gửi Khiếu Nại',
    quickSwitchTitle: 'Tài Khoản Đã Đăng Nhập (Chuyển Nhanh)',
    navAccountInfo: 'Thông Tin Tài Khoản',
    navPreferences: 'Ngôn Ngữ, Thông Báo & Giao Diện',
    navMyRatings: 'Điểm Uy Tín Giao Đồ Của Tôi',
    navSecurity: 'Mật Khẩu & Xác Thực',
    navSafety: 'Trạng Thái An Toàn & Khiếu Nại',
    navSupport: 'Hướng Dẫn Tiền Mặt & Báo Cáo',
    profileInfoTitle: 'Thông Tin Cá Nhân',
    profileInfoSub: 'Cập nhật đúng cơ sở VinSchool và khối lớp để hẹn gặp giao nhận thuận tiện.',
    studentNameLabel: 'Họ và Tên Học Sinh',
    verifiedEmailLabel: 'Email VinSchool Đã Xác Thực',
    gradeLabel: 'Khối Lớp',
    saveProfileBtn: 'Lưu Thay Đổi Hồ Sơ',
    savingText: 'Đang lưu...',
    prefsTitle: 'Ngôn Ngữ, Giao Diện, Thông Báo & Quyền Riêng Tư',
    prefsSub: 'Chuyển đổi toàn bộ website giữa Tiếng Việt và English và tùy chỉnh quyền riêng tư.',
    darkModeLabel: 'Giao Diện Xanh Navy Tối',
    darkModeDesc: 'Chuyển đổi giữa nền Xanh Navy đậm và nền Sáng',
    navyDarkValue: 'Navy Tối',
    lightModeValue: 'Nền Sáng',
    languageLabel: 'Ngôn Ngữ Website / Language',
    languageDesc: 'Đổi toàn bộ chữ trên website sang Tiếng Việt hoặc English',
    notifSectionTitle: 'Cài Đặt Thông Báo',
    notifOrdersLabel: 'Cập Nhật Đơn Hàng & Trao Đổi',
    notifOrdersDesc: 'Báo khi có bạn học đặt hẹn mua tiền mặt hoặc gửi đề xuất đổi đồ',
    notifSecurityLabel: 'Cảnh Báo Bảo Mật & Xác Thực',
    notifSecurityDesc: 'Thông báo đăng nhập và nhắc nhở xác thực tài khoản',
    privacySectionTitle: 'Cài Đặt Quyền Riêng Tư',
    privacyGradeLabel: 'Hiện Khối Lớp Trên Tin Đăng',
    privacyGradeDesc: 'Hiển thị khối lớp bên cạnh tên của bạn trên thẻ sản phẩm',
    privacyCampusLabel: 'Hiện Tên Cơ Sở Trên Hồ Sơ',
    privacyCampusDesc: 'Giúp bạn học cùng cơ sở dễ tìm sản phẩm gần mình',
    enabledText: 'Đang Bật',
    disabledText: 'Đang Tắt',
    myHandoffRatingTitle: 'Điểm Đánh Giá Giao Sản Phẩm Của Bạn',
    myHandoffRatingSub: 'Cho học sinh khác biết bạn giao đồ đúng hẹn, trung thực và đáng tin cậy đến mức nào.',
    noReviewsYetText: 'Hãy hoàn tất các đơn tiền mặt hoặc trao đổi đồ để nhận đánh giá uy tín từ bạn học.',
    securityStatusLabel: 'Trạng Thái Xác Thực',
    verifiedStudentText: 'Học Sinh VinSchool Đã Xác Thực',
    pendingVerificationText: 'Đang Chờ Xác Thực',
    securityAuthorizedDesc: 'Bạn đã được phép mua bán tiền mặt và trao đổi đồ trên hệ thống.',
    securityPendingDesc: 'Xác thực email @stu.vinschool.edu.vn để mở khóa quyền mua, bán và đổi đồ.',
    changePasswordTitle: 'Đổi Mật Khẩu',
    currentPasswordLabel: 'Mật Khẩu Hiện Tại',
    newPasswordLabel: 'Mật Khẩu Mới (tối thiểu 8 ký tự)',
    updatePasswordBtn: 'Cập Nhật Mật Khẩu',
    safetyTitle: 'Trạng Thái An Toàn & Khiếu Nại',
    safetySub: 'VinMarket áp dụng quy tắc an toàn theo cấp độ để giữ môi trường trao đổi văn minh.',
    currentStandingLabel: 'Trạng Thái Hiện Tại',
    goodStandingText: 'Tài Khoản Tốt (Không Bị Hạn Chế)',
    modHistoryTitle: 'Lịch Sử Kiểm Duyệt',
    submitAppealTitle: 'Gửi Đơn Khiếu Nại',
    appealPlaceholder: 'Giải thích lý do bạn cho rằng cảnh báo hoặc hạn chế này cần được xem xét lại...',
    sendAppealBtn: 'Gửi Khiếu Nại Tới Thầy Cô Quản Trị',
    yourAppealsTitle: 'Khiếu Nại Đã Gửi',
    supportTitle: 'Hướng Dẫn Tiền Mặt Trực Tiếp & Báo Cáo Sự Cố',
    supportSub: 'Đọc kỹ quy tắc gặp mặt ngoài đời thực và miễn trừ trách nhiệm lừa đảo trước khi giao dịch.',
    faqMeetupQ: 'Việc mua bán và thanh toán diễn ra như thế nào?',
    faqMeetupA:
      'Tất cả giao dịch mua bán và trao đổi đều thực hiện gặp mặt trực tiếp ngoài đời thực (tại Cổng trường, Sân trường, Thư viện...) và trả bằng tiền giấy (tiền mặt VNĐ) hoặc đổi đồ trực tiếp. Website không có thanh toán online.',
    faqCashQ: 'VinMarket có chịu trách nhiệm nếu tôi bị lừa đảo không?',
    faqCashA:
      'Không. VinMarket và nhà trường KHÔNG chịu trách nhiệm nếu bạn bị lừa đảo, mất tiền mặt hoặc nhận hàng không đúng mô tả. Luôn kiểm tra kỹ sản phẩm trực tiếp trước khi đưa tiền hoặc đồ.',
    faqProhibitedQ: 'Những mặt hàng nào bị cấm?',
    faqProhibitedA:
      'Vũ khí, vật nguy hiểm, thuốc lá điện tử, đồ uống có cồn, đề thi bị lộ hoặc hành vi lừa đảo tài chính đều bị cấm tuyệt đối và sẽ bị khóa tài khoản.',
    reportProblemTitle: 'Báo Cáo Sự Cố Hoặc Dấu Hiệu Lừa Đảo',
    reportProblemPlaceholder: 'Mô tả rõ sự việc để đội ngũ quản trị nhà trường hỗ trợ...',

    authSignInTitle: 'Đăng Nhập Bằng Google',
    authVerifyTitle: 'Xác Thực Email Học Sinh',
    authSubtitle: 'Chỉ dùng tài khoản Google @stu.vinschool.edu.vn · Không cần đăng ký',
    signInGoogleLoading: 'Đang kết nối Google...',
    googleFirstTimeNote: 'Tùy chọn cho lần đăng nhập đầu tiên: chọn cơ sở và khối lớp VinSchool của bạn.',
    googleStudentOnlyNote: 'Chỉ chấp nhận tài khoản Google học sinh @stu.vinschool.edu.vn. Không cần đăng ký thủ công.',
    googleSecurityManagedTitle: 'Đăng Nhập Qua Google Đang Hoạt Động',
    googleSecurityManagedDesc:
      'Tài khoản học sinh của bạn dùng Đăng Nhập Google (@stu.vinschool.edu.vn). Mật khẩu và bảo mật 2 lớp được quản lý trực tiếp bởi Google.',
    verifyCodeLabel: 'Mã Xác Thực 6 Số',
    verifyAccountBtn: 'Xác Thực Tài Khoản',
    resendBtn: 'Gửi Lại',
    openSandboxInboxBtn: 'Mở Hộp Thư Thử Nghiệm Trong Trường',
    quickDemoSwitcherTitle: 'Chuyển Nhanh Tài Khoản Học Sinh Mẫu',
    studentEmailOnlyError: 'Chỉ chấp nhận tài khoản Google học sinh có đuôi @stu.vinschool.edu.vn.',
    fullNameLabel: 'Họ và Tên',
    vinEmailLabel: 'Email VinSchool',
    passwordLabel: 'Mật Khẩu',
    signingInText: 'Đang đăng nhập...',
    tabSignIn: 'Đăng Nhập',

    adminTitle: 'Cổng Quản Trị Học Sinh VinSchool',
    adminSub: 'Giám sát an toàn học đường, xác thực học sinh, xử lý báo cáo & khiếu nại và quản lý danh mục.',
    adminClaimTitle: 'Kích Hoạt Tài Khoản Quản Trị Viên',
    adminClaimSub: 'Thiết lập lần đầu: tạo tài khoản kiểm duyệt viên chính thức của nhà trường.',
    adminRestrictedSub: 'Chỉ dành cho giáo viên / cán bộ quản trị VinSchool được ủy quyền.',
  },
};

export function translateCategory(name: string, slug: string, lang: LanguageCode): string {
  if (lang === 'en') return name;
  const map: Record<string, string> = {
    'books-supplies': 'Sách & Đồ Dùng Học Tập',
    stationery: 'Văn Phòng Phẩm',
    electronics: 'Điện Tử & Phụ Kiện',
    clothing: 'Quần Áo & Đồng Phục',
    sports: 'Dụng Cụ Thể Thao',
    handmade: 'Đồ Thủ Công (Handmade)',
    other: 'Đồ Dùng Hợp Lệ Khác',
  };
  return map[slug] ?? name;
}

export function translateCondition(condition: string, lang: LanguageCode): string {
  if (lang === 'en') return condition;
  const map: Record<string, string> = {
    'Brand New': 'Mới 100%',
    'Like New': 'Như Mới',
    Good: 'Còn Tốt',
    Fair: 'Đã Qua Sử Dụng',
  };
  return map[condition] ?? condition;
}

export function translateDeliveryMethod(method: string, lang: LanguageCode): string {
  if (lang === 'en') return method;
  const map: Record<string, string> = {
    'Campus Pickup': 'Gặp Trực Tiếp Tại Trường',
    'Classroom Drop-off': 'Giao Tại Lớp / Hành Lang',
    Both: 'Linh Hoạt Cả Hai',
  };
  return map[method] ?? method;
}

export function translateMeetupSpot(spot: string, lang: LanguageCode): string {
  if (lang === 'en') return spot;
  const map: Record<string, string> = {
    'School Main Gate': 'Cổng Chính Trường',
    'Campus Courtyard': 'Sân Trường / Khu Chung',
    'Main Library Entrance': 'Trước Cửa Thư Viện Chính',
    'Cafeteria Outdoor Tables': 'Bàn Ngoài Trời Căn Tin',
    'After-School Pickup Zone': 'Khu Vực Đón Học Sinh',
  };
  return map[spot] ?? spot;
}

export function translateStatus(status: string, lang: LanguageCode): string {
  if (lang === 'en') {
    const enMap: Record<string, string> = {
      pending: 'Pending',
      confirmed: 'Confirmed',
      accepted: 'Accepted',
      completed: 'Completed',
      cancelled: 'Cancelled',
      declined: 'Declined',
      available: 'Available',
      active: 'Active',
      paused: 'Paused',
      sold: 'Sold',
      removed: 'Removed',
    };
    return enMap[status] ?? status;
  }
  const viMap: Record<string, string> = {
    pending: 'Chờ Xác Nhận',
    confirmed: 'Đã Hẹn Gặp',
    accepted: 'Đã Chấp Nhận Đổi',
    completed: 'Đã Hoàn Tất',
    cancelled: 'Đã Hủy',
    declined: 'Đã Từ Chối',
    available: 'Đang Mở Bán',
    active: 'Đang Đăng',
    paused: 'Đang Ẩn',
    sold: 'Đã Bán / Hết',
    removed: 'Đã Gỡ',
  };
  return viMap[status] ?? status;
}

export function formatDateLocale(iso: string, lang: LanguageCode): string {
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
