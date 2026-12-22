import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta({
  path: '/privacy-policy',
  title: 'Privacy Policy - CLATians',
  description: 'Privacy Policy for CLATians Mobile Application and related services.',
});

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white p-8 shadow-md rounded-lg">
        <h1 className="text-3xl font-bold mb-6 text-gray-900">PRIVACY POLICY</h1>
        <div className="prose prose-blue max-w-none text-gray-700 space-y-4">
          <p>
            <strong>Effective Date:</strong> 25 September 2026<br />
            <strong>Last Updated:</strong> 25 September 2026
          </p>

          <p>
            CLATians (“CLATians”, “we”, “us”, “our”) is committed to protecting the privacy and personal information of students, parents/guardians, educators, and other users who use the CLATians Mobile Application (“App”) and related services.
          </p>
          <p>
            This Privacy Policy explains what information we may collect, why we collect it, how we use and protect it, when it may be shared, and what choices and rights may be available to users.
          </p>
          <p>
            By downloading, accessing, registering with, or using the CLATians App or related services, you acknowledge that you have read and understood this Privacy Policy.
          </p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">1. ABOUT CLATians</h2>
          <p>
            CLATians is an educational and law-entrance preparation platform providing educational services including, as applicable:
          </p>
          <ul className="list-disc pl-6 space-y-1">
            <li>CLAT and other law entrance examination preparation;</li>
            <li>Online and recorded classes;</li>
            <li>Study materials;</li>
            <li>Mock tests and test series;</li>
            <li>Practice questions;</li>
            <li>Performance analysis;</li>
            <li>Course progress tracking;</li>
            <li>Educational announcements;</li>
            <li>Student support;</li>
            <li>Scholarships and academic programmes; and</li>
            <li>Other educational services offered through the App or CLATians website.</li>
          </ul>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">2. INFORMATION WE MAY COLLECT</h2>
          <p>Depending on how you use the App and the features available to you, CLATians may collect the following categories of information.</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">2.1 Account and Registration Information</h3>
          <p>When you create or use an account, we may collect:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Full name;</li>
            <li>Mobile number;</li>
            <li>Email address;</li>
            <li>Date of birth or age;</li>
            <li>City, state or other basic demographic information;</li>
            <li>Educational information;</li>
            <li>School/college information;</li>
            <li>Examination or course preferences;</li>
            <li>Parent/guardian details where applicable;</li>
            <li>Profile photograph, where you voluntarily provide one; and</li>
            <li>Other information necessary to create and manage your account.</li>
          </ul>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">2.2 Educational Information</h3>
          <p>To provide educational services, we may collect information relating to your use of our learning platform, including:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Course enrolments;</li>
            <li>Classes accessed;</li>
            <li>Videos or lessons accessed;</li>
            <li>Study-material usage;</li>
            <li>Mock-test attempts;</li>
            <li>Questions attempted;</li>
            <li>Answers submitted;</li>
            <li>Marks and scores;</li>
            <li>Test completion information;</li>
            <li>Course progress;</li>
            <li>Learning activity;</li>
            <li>Performance reports; and</li>
            <li>Certificates or course-completion information.</li>
          </ul>
          <p>This information may be used to provide academic feedback and improve the learning experience.</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">2.3 Transaction and Payment Information</h3>
          <p>If you purchase a course, test series, subscription, or other paid service, payment transactions may be processed through third-party payment service providers.</p>
          <p>Depending on the payment method and service provider, CLATians may receive information such as:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Order ID;</li>
            <li>Transaction ID;</li>
            <li>Amount;</li>
            <li>Date and time of transaction;</li>
            <li>Course or product purchased;</li>
            <li>Payment status; and</li>
            <li>Limited transaction-related information.</li>
          </ul>
          <p>Payment credentials such as complete card details, banking credentials, UPI credentials, or other sensitive financial information may be processed directly by the relevant payment service provider.</p>
          <p>CLATians does not intend to collect or store complete payment credentials unless specifically required for a legitimate and disclosed purpose.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">3. DEVICE AND TECHNICAL INFORMATION</h2>
          <p>When you use the App, certain technical information may be collected automatically, depending on the App&apos;s configuration and services being used.</p>
          <p>This may include:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Device type and model;</li>
            <li>Operating system and version;</li>
            <li>App version;</li>
            <li>IP address;</li>
            <li>Device identifiers;</li>
            <li>Network information;</li>
            <li>Browser information, where applicable;</li>
            <li>Crash reports;</li>
            <li>Error logs;</li>
            <li>Session information;</li>
            <li>Security-related information; and</li>
            <li>General App usage information.</li>
          </ul>
          <p>This information may be used to maintain security, diagnose technical problems, improve App performance, and provide the Services.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">4. APP PERMISSIONS</h2>
          <p>Depending on the features implemented in a particular version of the App, CLATians may request certain device permissions.</p>
          <p>Examples may include:</p>

          <h3 className="text-lg font-medium mt-4 mb-2 text-gray-800">Notifications</h3>
          <p>Used for class reminders, test announcements, course updates, important educational information and service-related notifications.</p>

          <h3 className="text-lg font-medium mt-4 mb-2 text-gray-800">Camera</h3>
          <p>If a camera-enabled feature is introduced, camera access may be requested only for that feature and subject to the permission granted by the user.</p>

          <h3 className="text-lg font-medium mt-4 mb-2 text-gray-800">Microphone</h3>
          <p>If voice-enabled features are introduced, microphone access may be requested for those features.</p>

          <h3 className="text-lg font-medium mt-4 mb-2 text-gray-800">Storage / Photos / Files</h3>
          <p>If the App provides functionality for uploading or accessing files, documents, profile photographs, or other learning-related materials, the relevant permission may be requested.</p>

          <h3 className="text-lg font-medium mt-4 mb-2 text-gray-800">Location</h3>
          <p>If a future feature requires location information, location access may be requested only when reasonably necessary for that feature and subject to the user&apos;s permission.</p>

          <p className="mt-4 font-semibold">CLATians does not intend to request device permissions merely for unrelated purposes.</p>
          <p>The actual permissions used by a particular version of the App may vary depending on the features available in that version.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">5. HOW WE USE INFORMATION</h2>
          <p>We may use personal information for the following purposes:</p>
          <ol className="list-decimal pl-6 space-y-1">
            <li>Creating and managing user accounts;</li>
            <li>Providing courses and educational services;</li>
            <li>Enrolling students in courses and test series;</li>
            <li>Providing online classes and learning materials;</li>
            <li>Conducting tests and assessments;</li>
            <li>Calculating scores and generating performance reports;</li>
            <li>Tracking course progress;</li>
            <li>Providing student support;</li>
            <li>Processing and confirming transactions;</li>
            <li>Sending important account-related communications;</li>
            <li>Sending educational notifications and reminders;</li>
            <li>Maintaining the security of the App;</li>
            <li>Detecting and preventing fraud, misuse or unauthorized access;</li>
            <li>Troubleshooting technical issues;</li>
            <li>Improving our content, technology and educational services;</li>
            <li>Conducting internal analytics and operational analysis;</li>
            <li>Complying with applicable legal and regulatory requirements; and</li>
            <li>Protecting the rights, property and safety of CLATians and its users.</li>
          </ol>
          <p className="mt-4">Where appropriate, we may use aggregated or de-identified information for analytics, research and improvement of our educational services.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">6. EDUCATIONAL PERFORMANCE DATA</h2>
          <p>CLATians may process student performance information to provide educational services.</p>
          <p>For example, we may use test scores and learning activity to:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Generate performance reports;</li>
            <li>Identify areas requiring improvement;</li>
            <li>Provide personalized academic feedback;</li>
            <li>Track progress;</li>
            <li>Compare performance across tests or courses where appropriate;</li>
            <li>Improve educational content; and</li>
            <li>Help students prepare more effectively.</li>
          </ul>
          <p>Such information will be handled in accordance with applicable privacy and data-protection requirements.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">7. COMMUNICATIONS</h2>
          <p>We may communicate with users through:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Email;</li>
            <li>SMS;</li>
            <li>Phone calls;</li>
            <li>Push notifications;</li>
            <li>In-App notifications;</li>
            <li>WhatsApp or other communication channels, where applicable; and</li>
            <li>Other communication methods reasonably necessary to provide our Services.</li>
          </ul>

          <p className="mt-4">Communications may include:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Account information;</li>
            <li>Course-related information;</li>
            <li>Class schedules;</li>
            <li>Test announcements;</li>
            <li>Payment confirmations;</li>
            <li>Support responses;</li>
            <li>Security notifications;</li>
            <li>Important service updates; and</li>
            <li>Educational or promotional communications, where permitted by applicable law.</li>
          </ul>
          <p className="mt-4">Users may be able to control certain promotional communications through available opt-out mechanisms.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">8. COOKIES AND SIMILAR TECHNOLOGIES</h2>
          <p>Our website and related online services may use cookies, local storage, pixels, SDKs, analytics tools, or similar technologies.</p>
          <p>These technologies may be used for:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Authentication;</li>
            <li>Maintaining sessions;</li>
            <li>Remembering preferences;</li>
            <li>Security;</li>
            <li>Analytics;</li>
            <li>Performance monitoring;</li>
            <li>Troubleshooting; and</li>
            <li>Improving user experience.</li>
          </ul>
          <p className="mt-4">The use of such technologies may vary depending on the service and technology infrastructure in use.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">9. THIRD-PARTY SERVICE PROVIDERS</h2>
          <p>CLATians may use third-party service providers to operate and improve the App.</p>
          <p>These may include providers supporting:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Cloud hosting;</li>
            <li>Database and infrastructure services;</li>
            <li>Authentication;</li>
            <li>Payment processing;</li>
            <li>Push notifications;</li>
            <li>Analytics;</li>
            <li>Crash reporting;</li>
            <li>Customer support;</li>
            <li>Communication;</li>
            <li>Content delivery; and</li>
            <li>Security.</li>
          </ul>
          <p className="mt-4">Such providers may process information on behalf of CLATians or as otherwise permitted under applicable law.</p>
          <p>Where appropriate, we seek to use service providers that maintain reasonable security and privacy practices.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">10. INFORMATION SHARING</h2>
          <p>CLATians does not intend to sell users&apos; personal information as a standalone commercial product.</p>
          <p>We may disclose information in the following circumstances:</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">10.1 Service Providers</h3>
          <p>Information may be shared with service providers who assist us in operating the App and delivering our Services.</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">10.2 Payment Processing</h3>
          <p>Relevant transaction information may be shared with payment service providers to process payments.</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">10.3 Legal Requirements</h3>
          <p>Information may be disclosed where required by applicable law, regulation, court order, governmental request, or legal process.</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">10.4 Security and Fraud Prevention</h3>
          <p>Information may be disclosed where reasonably necessary to investigate or prevent fraud, security incidents, unauthorized access, misuse, or threats to the rights and safety of users or CLATians.</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">10.5 Business Transactions</h3>
          <p>In the event of a merger, acquisition, restructuring, financing, sale of assets, or similar business transaction, personal information may be transferred as part of the relevant transaction, subject to applicable law.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">11. CHILDREN AND STUDENT PRIVACY</h2>
          <p>CLATians provides educational services that may be used by students, including students who may be below 18 years of age.</p>
          <p>Under India&apos;s Digital Personal Data Protection framework, a child is an individual who has not completed 18 years of age. Applicable requirements may include obtaining verifiable parental consent before processing personal data of a child and restrictions concerning tracking, behavioural monitoring and targeted advertising directed at children.</p>
          <p>Accordingly, where legally required, CLATians will seek appropriate parental or lawful-guardian consent before processing a child&apos;s personal data.</p>
          <p>Parents or lawful guardians may contact CLATians regarding the personal information of a child using the contact details provided in this Privacy Policy.</p>
          <p>We do not knowingly seek unnecessary personal information from children.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">12. DATA SECURITY</h2>
          <p>CLATians takes reasonable technical and organisational measures intended to protect personal information against:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Unauthorized access;</li>
            <li>Unauthorized disclosure;</li>
            <li>Loss;</li>
            <li>Misuse;</li>
            <li>Alteration;</li>
            <li>Destruction; and</li>
            <li>Other reasonably foreseeable security risks.</li>
          </ul>
          <p className="mt-4">Security measures may include appropriate access controls, authentication mechanisms, secure transmission practices, system monitoring and other safeguards appropriate to the nature of the information.</p>
          <p>However, no electronic transmission, internet service or storage system can be guaranteed to be completely secure.</p>
          <p>Users should also protect their account credentials and should not share passwords, OTPs or other authentication information with anyone.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">13. DATA RETENTION</h2>
          <p>We retain personal information only for as long as reasonably necessary for the purposes described in this Privacy Policy, including:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Providing Services;</li>
            <li>Maintaining user accounts;</li>
            <li>Maintaining academic records;</li>
            <li>Processing transactions;</li>
            <li>Customer support;</li>
            <li>Security and fraud prevention;</li>
            <li>Legal and regulatory compliance;</li>
            <li>Accounting and tax requirements;</li>
            <li>Resolving disputes; and</li>
            <li>Protecting our legitimate interests.</li>
          </ul>
          <p className="mt-4">When personal information is no longer required, CLATians may delete, anonymize, or securely dispose of it, subject to applicable legal or regulatory requirements.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">14. ACCOUNT DELETION AND DATA DELETION</h2>
          <p>Users may request deletion of their CLATians account and associated personal information, subject to applicable law and legitimate retention requirements.</p>
          <p>Where account creation is available, CLATians intends to provide:</p>
          <ol className="list-decimal pl-6 space-y-1">
            <li>An accessible mechanism within the App for initiating account deletion; and</li>
            <li>An external mechanism through which users can request account and associated data deletion.</li>
          </ol>
          <p className="mt-4">Google Play&apos;s current requirements provide that apps allowing account creation must provide an in-app deletion path as well as a web resource for deletion requests.</p>

          <h3 className="text-xl font-medium mt-6 mb-3 text-gray-800">Account Deletion Request</h3>
          <p>Users may contact CLATians at:</p>
          <p>
            <strong>Email:</strong> <a href="mailto:info.ieepatna@gmail.com" className="text-blue-600 hover:underline">info.ieepatna@gmail.com</a><br />
            <strong>Subject:</strong> Account Deletion Request
          </p>
          <p className="mt-4">The request may require reasonable verification to confirm the identity of the account holder.</p>
          <p>Upon a valid deletion request, CLATians will delete or anonymize applicable personal information within a reasonable period, except information that we are legally required or otherwise permitted to retain, such as certain transaction, accounting, fraud-prevention, security, or dispute-related records.</p>
          <p>Where information has been shared with service providers for processing on behalf of CLATians, we may take appropriate steps to request deletion where required and applicable.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">15. USER RIGHTS</h2>
          <p>Subject to applicable law, users may have rights relating to their personal information, including rights to:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Obtain information about processing of their personal data;</li>
            <li>Request correction of inaccurate information;</li>
            <li>Request deletion of personal information where legally applicable;</li>
            <li>Withdraw consent where processing is based on consent;</li>
            <li>Raise privacy-related concerns;</li>
            <li>Request information regarding the handling of their personal data; and</li>
            <li>Submit a grievance relating to personal data processing.</li>
          </ul>
          <p className="mt-4">Requests may be subject to reasonable identity verification and applicable legal limitations.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">16. WITHDRAWAL OF CONSENT</h2>
          <p>Where processing is based on consent, users may withdraw consent, subject to applicable law.</p>
          <p>Withdrawal of consent may affect our ability to provide certain features or Services where the relevant information is necessary for providing those Services.</p>
          <p>Withdrawal of consent will not affect processing that we are legally permitted or required to undertake on another lawful basis.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">17. THIRD-PARTY LINKS</h2>
          <p>The App or communications from CLATians may contain links to third-party websites, applications or services.</p>
          <p>Such third-party services operate independently and may have their own privacy policies and terms.</p>
          <p>CLATians is not responsible for the privacy practices of third-party services that are outside our control.</p>
          <p>Users should review the applicable privacy policy before providing personal information to any third-party service.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">18. INTERNATIONAL PROCESSING</h2>
          <p>Depending on the technology infrastructure and service providers used by CLATians, personal information may be stored or processed in India or other jurisdictions.</p>
          <p>Where personal information is transferred or processed outside India, CLATians will take reasonable steps to comply with applicable data-protection requirements.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">19. DATA BREACHES AND SECURITY INCIDENTS</h2>
          <p>If CLATians becomes aware of a personal-data breach requiring notification under applicable law, we will take appropriate steps to investigate, contain and address the incident and provide notifications to affected persons or authorities where required.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">20. CHANGES TO THIS PRIVACY POLICY</h2>
          <p>We may update this Privacy Policy from time to time because of:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Changes in our Services;</li>
            <li>New App features;</li>
            <li>Changes in technology;</li>
            <li>Changes in data-processing practices;</li>
            <li>Changes in applicable laws or regulations; or</li>
            <li>Other operational requirements.</li>
          </ul>
          <p className="mt-4">When material changes are made, we may provide notice through the App, website, email, or other appropriate means.</p>
          <p>The latest version will contain the applicable <strong>“Last Updated”</strong> date.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">21. GOVERNING LAW</h2>
          <p>This Privacy Policy shall be governed by the applicable laws of India.</p>
          <p>Any dispute relating to this Privacy Policy or the Services shall be subject to the jurisdiction of the courts having appropriate jurisdiction in India, subject to applicable law.</p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">22. CONTACT AND PRIVACY GRIEVANCES</h2>
          <p>For questions, privacy requests, account deletion requests, or complaints concerning the handling of personal information, please contact:</p>
          <p className="mt-4">
            <strong>CLATians</strong><br />
            <strong>Website:</strong> <a href="https://clatians.com" className="text-blue-600 hover:underline">https://clatians.com</a><br />
            <strong>Email:</strong> <a href="mailto:info.ieepatna@gmail.com" className="text-blue-600 hover:underline">info.ieepatna@gmail.com</a>
          </p>
          <p className="mt-4">For privacy-related matters, please use the subject line:</p>
          <p><strong>“Privacy Request – CLATians Mobile App”</strong></p>
          <p className="mt-4">For account deletion:</p>
          <p><strong>“Account Deletion Request – CLATians”</strong></p>

          <hr className="my-6 border-gray-200" />

          <h2 className="text-2xl font-semibold mt-8 mb-4 text-gray-800">23. USER ACKNOWLEDGEMENT</h2>
          <p>By using the CLATians Mobile App, the user acknowledges that they have read and understood this Privacy Policy.</p>
          <p>Where consent is required under applicable law, the relevant consent mechanism will be presented to the user before the applicable personal information is processed.</p>

          <p className="mt-12 text-center text-sm text-gray-500">
            <strong>© 2026 CLATians. All Rights Reserved.</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
