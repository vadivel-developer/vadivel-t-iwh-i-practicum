require('dotenv').config();
const express = require('express');
const axios = require('axios');
const app = express();
const objectUrl = 'https://api.hubapi.com/crm/v3/objects/2-273835889';
const properties = ['name', 'species', 'care_notes'];

app.set('view engine', 'pug');
app.use(express.static(__dirname + '/public'));
app.use(express.urlencoded({ extended: true }));

function hubspotConfig() {
    if (!process.env.PRIVATE_APP_ACCESS) throw new Error('Set PRIVATE_APP_ACCESS in .env');
    return { headers: { Authorization: 'Bearer ' + process.env.PRIVATE_APP_ACCESS } };
}

app.get('/', (req, res) => {
    getPlants()
    .then(records => res.render('homepage', { records }))
    .catch(error => { console.error(error.response?.status || error.message); res.status(500).send('Could not retrieve plants. Check the token and permissions.'); });
});

app.get('/update-cobj', (req, res) => res.render('updates'));

app.post('/update-cobj', (req, res) => {
    const values = Object.fromEntries(properties.map(key => [key, (req.body[key] || '').trim()]));
    if (properties.some(key => !values[key])) return res.status(400).send('All fields are required.');
    axios.post(objectUrl, { properties: values }, hubspotConfig())
    .then(() => res.redirect('/'))
    .catch(error => { console.error(error.response?.status || error.message); res.status(500).send('Could not create plant. Check the token and permissions.'); });
});

const port = process.env.PORT || 3000;
app.listen(port, '127.0.0.1', () => console.log('App listening at http://127.0.0.1:' + port));

async function getPlants(after, records = []) {
    const { data } = await axios.get(objectUrl, { ...hubspotConfig(), params: { properties: properties.join(','), limit: 100, after } });
    const all = records.concat(data.results);
    return data.paging?.next?.after ? getPlants(data.paging.next.after, all) : all;
}
