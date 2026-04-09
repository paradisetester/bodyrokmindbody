import axios from 'axios';

const BASE_URL = 'https://api.mindbodyonline.com/public/v6';
const headers = {
  'Content-Type': 'application/json',
  'Api-Key': '9e65e3de3420482481556e7152a56ecb',
  'SiteId': '-99',
};

const { data: authData } = await axios.post(`${BASE_URL}/usertoken/issue`, {
  Username: 'mindbodysandboxsite@gmail.com',
  Password: 'Apitest1234',
}, { headers });

const token = authData.AccessToken;
console.log('✅ Authenticated\n');

const { data } = await axios.get(`${BASE_URL}/sale/services?limit=200`, {
  headers: { ...headers, Authorization: `Bearer ${token}` },
});

const services = data.Services || [];
console.log(`Found ${services.length} services:\n`);
services.forEach(s => {
  console.log(`ID: ${s.Id} | Name: ${s.Name} | Price: $${s.Price}`);
});
