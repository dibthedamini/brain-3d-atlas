#!/usr/bin/env python3
"""Build structures-content.json from the 6 surgical-anatomy lessons + taxonomy.
Medical text is taken only from lessons-en/brain-anatomy-*.json (body) and
brain-3d-taxonomy.md. Curated entries below are short faithful excerpts of
lesson sentences; auto entries reuse verbatim lesson sentences that mention
the structure. Structures without lesson coverage keep empty fields.
"""
import json, re, os

APP = "/home/hatch/workspace/brain-3d/app"
MANIFEST = json.load(open(f"{APP}/public/models/manifest.json"))

def strip(h):
    h = re.sub(r'<script.*?</script>', '', h, flags=re.S | re.I)
    h = re.sub(r'<style.*?</style>', '', h, flags=re.S | re.I)
    h = re.sub(r'<h[1-6][^>]*>', '\n\n## ', h, flags=re.I)
    h = re.sub(r'</h[1-6]>', '\n', h, flags=re.I)
    h = re.sub(r'<li[^>]*>', '\n- ', h, flags=re.I)
    h = re.sub(r'<p[^>]*>', '\n\n', h, flags=re.I)
    h = re.sub(r'<br[^>]*>', '\n', h, flags=re.I)
    h = re.sub(r'<[^>]+>', '', h)
    h = h.replace('&nbsp;', ' ').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
    h = re.sub(r'[ \t]+', ' ', h)
    h = re.sub(r'\n{3,}', '\n\n', h)
    return h.strip()

LESSONS = {}
for i in range(1, 7):
    d = json.load(open(f"/home/hatch/workspace/neurosurgery-library-site/lessons-en/brain-anatomy-{i}.json"))
    LESSONS[i] = {"id": d["id"], "title": d["title"], "text": strip(d["body"])}

# Sentences per lesson (for auto-extraction)
def sentences(text):
    out = []
    for chunk in re.split(r'\n+', text):
        chunk = chunk.strip().lstrip('- ').strip()
        if len(chunk) < 25 or len(chunk) > 320:
            continue
        if chunk.startswith('##') or '|' in chunk[:40]:
            continue
        out.append(chunk)
    return out

LESSON_SENTS = {i: sentences(LESSONS[i]["text"]) for i in LESSONS}

# ---- Curated entries: label -> fields (faithful short excerpts of lessons) ----
# lessons: list of session numbers
C = {}
def cur(label, lessons, definition="", relations="", function="", clinical_pearl="", surgical_note=""):
    C[label] = {"lessons": lessons, "definition": definition, "relations": relations,
                "function": function, "clinical_pearl": clinical_pearl, "surgical_note": surgical_note}

cur("Central sulcus", [1], "Runs from medial to lateral, from superior to inferior, and from posterior to anterior; separates motor and sensory cortex.",
    "Frontal lobe posterior border; parietal lobe anterior border. Usually does not reach the sylvian fissure because of the subcentral gyrus (pli de passage frontopariétal inférieur).",
    "Separates primary motor cortex (precentral) from primary somatosensory cortex (postcentral).",
    "Continuous in about 92% of cases (lesson board fact).", "Rolandic surgery landmark; the omega-shaped hand knob marks the hand motor cortex (Omega sign = most reliable MRI marker).")
cur("Precentral gyrus", [1, 2], "Primary motor cortex (M1), anterior bank of the central sulcus.",
    "Overlies the posterior limb of the internal capsule and the posterior part of the lentiform nucleus.",
    "Primary motor cortex; hand area marked by the omega-shaped hand knob.",
    "Omega sign = the most reliable MRI marker of the hand motor cortex.", "Posterior insula surgery threatens the corticospinal tract / internal capsule deep to this region.")
cur("Postcentral gyrus", [1, 2], "Primary somatosensory cortex (S1), posterior bank of the central sulcus.",
    "Aligned with the Heschl gyrus in the coronal plane of the external acoustic meatus.",
    "Primary somatosensation.", "", "Postcentral operculum covers the posterior insula.")
cur("Insula (Subcentral gyrus and ant. and post. sulci)", [1, 2], "Insular cortex: insular pole, short gyri (3 to 5 anteriorly), long gyri posteriorly, central sulcus of the insula, circular sulcus.",
    "Deep relations: extreme capsule, claustrum, external capsule, putamen, internal capsule, thalamus. The insula is the cortical covering of the central core.",
    "Outer surface of the central core (claustrum, capsules, basal ganglia, thalamus).",
    "Insula = the lid over the central core (memory layer). The central sulcus of the insula is parallel to the central sulcus of the brain.",
    "Pars triangularis/opercularis cover the anterior insula; precentral/postcentral opercula cover the posterior insula. Deep Sylvian dissection endangers the lenticulostriate perforators.")
cur("Circular sulcus of insula", [1, 3], "Circular (limiting) sulcus bounding the insula.", "M2 ends and M3 begins at the circular sulcus of the insula.", "", "", "M2 (insular) courses from limen insulae to the circular sulci within the sylvian cistern.")
cur("Lateral ventricle", [1, 2], "Five parts: frontal horn, body, atrium, occipital horn, temporal horn.",
    "The corpus callosum forms the roof of all parts. The lateral wall of the frontal horn is formed mainly by the head of the caudate. The intraparietal sulcus overlies the roof of the atrium and the occipital horn.",
    "CSF cavity of the cerebral hemisphere.", "Foramen of Monro surgery risks the thalamostriate and septal veins.",
    "The tapetum separates the ventricular cavity from the optic radiation; manipulation of the lateral wall of the atrium risks optic radiation injury.")
cur("Third ventricle", [2], "Midline diencephalic ventricle between the thalami.", "Choroidal fissure opening avoids traversing the thalamus (lesson).", "CSF pathway between the lateral ventricles (via Monro) and the aqueduct.", "", "")
cur("Fourth ventricle", [5], "Posterior-fossa ventricle between brainstem and cerebellum (Session 5: cerebellum + fourth ventricle architecture).", "Posterior fossa: occipital bone → brainstem → cerebellum → fourth ventricle (Session 5 block).", "CSF cavity of the posterior fossa.", "", "")
cur("Caudate nucleus", [1, 2], "Basal-ganglia nucleus arching around the lateral ventricle; head forms the lateral wall of the frontal horn.",
    "The caudate nucleus extends above the superior limit of the insula; imaged above the sylvian triangle (Session 3).",
    "Basal ganglia component of the central core.", "Sylvian trifurcation marks the anterior limit of the basal ganglia and the frontal horn location.", "")
cur("Putamen", [1, 2], "Lateral lentiform nucleus of the basal ganglia.",
    "Lateral-to-deep sequence: operculum → insula → extreme capsule → claustrum → external capsule → putamen → internal capsule → thalamus.",
    "Basal ganglia component of the central core.", "", "")
cur("Globus pallidus external", [2], "External segment of the globus pallidus (lentiform nucleus).", "Part of the basal ganglia complex deep to the insula (Session 2).", "Basal ganglia output circuitry.", "", "")
cur("Globus pallidus internal", [2], "Internal segment of the globus pallidus (lentiform nucleus).", "Part of the basal ganglia complex deep to the insula (Session 2).", "Basal ganglia output circuitry.", "", "")
cur("Corpus callosum", [2], "Segments: rostrum, genu, body, splenium.",
    "Forceps minor — frontal interhemispheric connection; forceps major — occipital interhemispheric connection; tapetum — roof/lateral wall of the ventricle.",
    "Interhemispheric commissural fibers; forms the roof of all parts of the lateral ventricle (Session 1).",
    "The tapetum is a callosal fiber system, not the optic radiation (misconception point).", "")
cur("Fornix", [2], "Fornix system of the limbic circuit (Session 2).", "Foramen of Monro lies between fornix and thalamus (abstraction table).", "Limbic memory circuitry.", "Foramen of Monro surgery risks memory deficit (table: memory deficit).", "")
cur("Optic radiation", [2], "Segments: anterior (Meyer loop), middle (macular fibers), posterior (superior bank fibers); terminates on the calcarine sulcus banks.",
    "The roof of the temporal horn contains the optic radiation; the tapetum separates it from the ventricle.",
    "Visual pathway from lateral geniculate body to calcarine cortex.",
    "Risk of superior quadrantanopia (temporal horn roof / Meyer loop).", "Dissection of the temporal horn roof risks Meyer loop injury.")
cur("Hippocampus", [2], "Medial temporal limbic structure in the floor of the temporal horn.", "Choroidal fissure is the medial temporal-horn safe ventricular opening (table).", "Memory (limbic).", "", "Choroidal fissure dissection risks the choroidal vessels and hippocampal structures.")
cur("Anterior commissure", [2], "Interhemispheric commissure listed with the white-matter systems of Session 2.", "", "Interhemispheric connection.", "", "")
cur("Superior frontal gyrus", [1], "Frontal-lobe gyrus above the superior frontal sulcus.", "The superior frontal/precentral configuration mirrors the superior parietal/postcentral configuration.", "Executive functions (frontal lobe: motor cortex, language production, executive functions).", "", "")
cur("Middle frontal gyrus", [1], "Frontal-lobe gyrus between the superior and inferior frontal sulci.", "", "Executive functions (frontal lobe).", "", "")
cur("Opercular part of inferior frontal gyrus", [1, 2], "Pars opercularis of the inferior frontal gyrus.",
    "Pars triangularis/opercularis cover the anterior insula.", "Language production (Broca region, dominant side).",
    "Inferior frontal/parietal resections on the dominant side carry aphasia risk.", "The apex of pars triangularis points toward the sylvian trifurcation.")
cur("Triangular part of inferior frontal gyrus", [1, 2], "Pars triangularis, divided by the anterior horizontal and anterior ascending rami of the sylvian fissure.",
    "Its apex points toward the sylvian trifurcation, which corresponds deep to it to the anterior limiting sulcus of the insula.",
    "Language production (Broca region, dominant side).",
    "The apex of pars triangularis marks the anterior horn and the anterior limit of the insula; the pterion overlies the sylvian trifurcation / anterior limit of the insula.",
    "Pterion ← pars triangularis ← anterior horn ← anterior limit of the basal ganglia (memory layer).")
cur("Orbital part of inferior frontal gyrus", [1, 3], "Pars orbitalis of the inferior frontal gyrus.", "Fusion area: pars orbitalis ↔ lateral (posterior) orbital gyri (Session 3).", "", "", "")
cur("Superior temporal gyrus (Lateral part)", [1], "Superior temporal gyrus of the temporal lobe.", "Deep relations of the temporal lobe: temporal horn, optic radiation, amygdala, hippocampus.", "Language comprehension network (temporal lobe).", "", "")
cur("Middle temporal gyrus", [1, 2], "Middle temporal gyrus between the superior and inferior temporal sulci.", "Middle temporal gyrus ← temporal horn (memory layer).", "Language comprehension network.", "", "Temporal-horn access corridor; roof contains the optic radiation.")
cur("Inferior temporal gyrus", [1], "Inferior temporal gyrus occupying both the lateral and basal surfaces.", "Basal sequence lateral→medial: inferior temporal gyrus → occipitotemporal sulcus → fusiform gyrus → collateral sulcus → parahippocampal gyrus (Session 3).", "", "", "")
cur("Angular gyrus", [1, 2], "Inferior parietal lobule gyrus wrapping around the end of the superior temporal sulcus.", "", "Language integration (angular/supramarginal, Session 2).", "", "")
cur("Supramarginal gyrus", [1, 2], "Inferior parietal lobule gyrus wrapping around the posterior ramus of the sylvian fissure.", "", "Language integration; somatosensation / spatial integration (parietal lobe).", "", "")
cur("Superior parietal lobule", [1], "Superior parietal lobule above the intraparietal sulcus.", "Medially, the superior parietal lobule continues as the precuneus.", "Somatosensation, spatial integration.", "", "")
cur("Precuneus", [1, 4], "Medial parietal cortex (medial continuation of the superior parietal lobule).", "Medial hemispheric surface organization (Session 4).", "", "", "")
cur("Cuneus", [4], "Medial occipital cortex above the calcarine sulcus.", "Calcarine sulcus system (Session 4).", "Visual processing (occipital lobe).", "", "")
cur("Calcarine sulcus", [1, 4], "Medial occipital sulcus; continuous in about 92% of cases (Session 1 board fact).", "Optic radiation terminates on its banks (Session 2).", "Primary visual cortex banks.", "", "")
cur("Collateral sulcus", [3], "Basal temporal–occipital sulcus; continuous in 100% of cases (Session 1 board fact).",
    "Forms the collateral eminence in the floor of the temporal horn and the atrial trigone; separates fusiform (lateral) from parahippocampal (medial) gyri.",
    "", "", "")
cur("Transverse temporal gyri", [1], "Heschl gyrus = anterior transverse temporal gyrus; planum temporale = posterior/middle transverse temporal gyri.",
    "The postcentral gyrus and Heschl gyrus are aligned with the coronal plane of the external acoustic meatus. The sylvian point lies above the medial end of Heschl gyrus (Session 3).",
    "Auditory cortex (Heschl = auditory).", "", "")
cur("Temporal plane", [1], "Planum temporale: posterior/middle transverse temporal gyri.", "", "Language comprehension network.", "", "")
cur("Middle cerebral artery (M1-segment)", [3], "M1 (sphenoidal): ICA bifurcation → limen insulae; related to the basal surface (region of origin of proximal perforators).",
    "M2 (insular): limen insulae → circular sulci; M3 (opercular): circular sulcus → opercular compartment; M4 (cortical): sylvian fissure → cortical distribution.",
    "Supplies the lateral convexity via M4 cortical branches.", "M1 is the main perforator-origin segment (lenticulostriate danger zone).", "Deep Sylvian dissection endangers the lenticulostriate perforators.")
cur("Insular branches of middle cerebral artery (M2)", [3], "M2 (insular) segment branches over the insula.", "M2 is entirely insular and confined within the sylvian cistern compartments.", "", "M2 is entirely insular (board fact).", "")
cur("Insular branches of middle cerebral artery (M2-segment)", [3], "M2 (insular) segment branches over the insula.", "M2 is entirely insular and confined within the sylvian cistern compartments.", "", "M2 is entirely insular (board fact).", "")
cur("Middle cerebral artery (M3 segment)", [3], "M3 (opercular): circular sulcus → opercular compartment; appears at the cortical surface.",
    "Sylvian point = terminal loop of the posterior branch of M3 as it exits the fissure, above the medial end of Heschl gyrus.",
    "", "Sylvian point = posterior M3 loop + posterior insula landmark + medial Heschl reference.", "")
cur("Middle cerebral artery (M3-segment)", [3], "M3 (opercular): circular sulcus → opercular compartment; appears at the cortical surface.",
    "Sylvian point = terminal loop of the posterior branch of M3 as it exits the fissure, above the medial end of Heschl gyrus.",
    "", "Sylvian point = posterior M3 loop + posterior insula landmark + medial Heschl reference.", "")
cur("Internal carotid artery", [3, 4], "ICA of the ICA–MCA–PCA basal axis (Session 4); bifurcates into ACA and MCA at the anterior perforated substance region.",
    "Entry of perforators at the APS: ICA / MCA / ACA perforators and the anterior choroidal artery, targeting basal ganglia, internal capsule and anterior thalamus.",
    "", "The APS is the landmark for tracing the ICA bifurcation via the olfactory tract.", "Sylvian stem communicates with the carotid/chiasmatic/olfactory cisterns (Session 1).")
cur("Anterior cerebral artery", [4], "ACA of the medial surface (ACA dominance, Session 4) and the ICA–MCA–PCA axis.", "Medial hemispheric surface arterial system (Session 4, Block 6).", "", "", "")
cur("Posterior cerebral artery", [3, 4], "PCA system of the posterior circulation (Sessions 3–4); part of the ICA–MCA–PCA axis.", "Perforator intersection zone: MCA–ICA–PCA (Session 4).", "", "", "")
cur("Posterior communicating artery", [3, 4], "Communicating segment linking the ICA to the PCA within the circle of Willis axis (Sessions 3–4).", "", "", "", "")
cur("Anterior communicating artery", [4], "Communicating segment between the two ACAs (medial-surface ACA system, Session 4).", "", "", "", "")
cur("Basilar artery", [5, 6], "Vertebrobasilar trunk of the posterior fossa arterial system (Sessions 5–6).", "Posterior fossa triad: vertebral / basilar / cerebellar arteries (Session 5).", "", "", "")
cur("Vertebral artery", [5], "Vertebral artery V-segments of the posterior fossa (Session 5, incl. V3 subsegments supplement).", "Suboccipital triangle contents include the vertebral artery (Session 5).", "", "", "")
cur("Posterior inferior cerebellar artery", [5, 6], "PICA — cerebellar artery of the posterior fossa triad (Sessions 5–6).", "Cerebellar arteries: PICA / AICA / SCA (Session 6).", "", "", "")
cur("Anterior inferior cerebellar artery", [6], "AICA — cerebellar artery related to the CPA and the VII/VIII complex (Session 6).", "CPA region anatomy and cranial-nerve arrangement (Session 6).", "", "", "")
cur("Superior cerebellar artery", [5, 6], "SCA — superior cerebellar artery of the posterior fossa triad (Sessions 5–6).", "Cerebellar arteries: PICA / AICA / SCA (Session 6).", "", "", "")
cur("Superior sagittal sinus", [3], "Superior sagittal sinus (SSS); frontal/parietal superficial drainage flows to the SSS or the superficial sylvian vein (Session 3).",
    "Vein of Trolard (superior anastomotic) connects the sylvian fissure to the SSS — the largest superior bridging vein, parietal dominance.",
    "", "The vein of Trolard connects the superior sagittal sinus to the sylvian fissure (board fact).", "")
cur("Transverse sinus", [3, 5], "Transverse sinus; the vein of Labbé (inferior anastomotic) connects the sylvian fissure to the transverse sinus.",
    "Deep temporal drainage goes via tentorial channels to the transverse/sigmoid junction (Session 3). Posterior fossa sinus landmarks (Session 5).",
    "", "The vein of Labbé is the main lateral temporal venous bridge to the transverse sinus (board fact).", "")
cur("Sigmoid sinus", [5, 6], "Sigmoid sinus of the posterior fossa (Session 5 sinus landmarks; Session 6 CPA region).", "", "", "", "")
cur("Cavernous sinus", [3], "Cavernous sinus system receiving the superficial sylvian vein via the sphenoparietal sinus (Session 3).",
    "Superficial sylvian vein → sphenoparietal sinus → cavernous sinus → inferior petrosal/basilar sinuses.",
    "", "The superficial sylvian vein drains to the cavernous sinus system via the sphenoparietal sinus (board fact).", "")
cur("Straight sinus", [4], "Straight sinus of the deep venous system (Session 4 deep venous system).", "", "", "", "")
cur("Adenohypophysis", [3], "Anterior pituitary in the sella; the pituitary stalk bounds the interpeduncular region anteriorly (with dorsum sellae + Liliequist membrane).", "Interpeduncular region boundaries (Session 3).", "Endocrine (anterior pituitary).", "", "")
cur("Optic chiasm", [3], "Chiasmatic cistern region; the sylvian stem communicates with the carotid/chiasmatic/olfactory cisterns (Session 1).", "", "Visual pathway crossing.", "", "")
cur("Optic tract", [3], "Posteromedial boundary of the anterior perforated substance (Session 3).", "APS boundaries: anterior olfactory striae; posteromedial optic tract; posterolateral uncus; lateral limen insulae.", "Visual pathway to the lateral geniculate body.", "", "")
cur("Lateral geniculate body", [2], "Thalamic visual relay giving rise to the optic radiation (Session 2).", "Optic radiation: Meyer loop (anterior) → inferior bank; posterior fibers → superior bank of calcarine sulcus.", "Visual relay.", "", "")
cur("Pulvinar", [2, 3], "Posterior thalamic nucleus; the sylvian point correlates with the atrial/thalamic pulvinar image (Session 3).", "Thalamus organization (Session 2).", "", "Sylvian point angiographic correlation: medial end of Heschl gyrus; posterior limit of the insula; atrial/thalamic pulvinar image.", "")
cur("Mamillary body", [3], "Mammillary bodies bound the interpeduncular region superiorly (with tuber cinereum + posterior perforated substance, Session 3).", "Fornix system (Session 2).", "Limbic (Papez circuit).", "", "")
cur("Pineal gland", [4, 5], "Pineal region at the posterior third ventricle / quadrigeminal area (Sessions 4–5 context).", "", "", "", "")
cur("Midbrain", [5], "Midbrain of the brainstem 'Rule of Three' organization (Session 5).", "Brainstem surface anatomy and neurovascular complexes (Session 5).", "", "", "")
cur("Pons", [5], "Pons of the brainstem (Session 5).", "Cranial-nerve exit mapping and posterior-fossa arterial triad (Session 5).", "", "", "")
cur("Medulla oblongata", [5], "Medulla of the brainstem (Session 5).", "Suboccipital triangle and vertebral artery relations (Session 5).", "", "", "")
cur("Aqueduct of midbrain", [5], "Cerebral aqueduct connecting the third and fourth ventricles (posterior-fossa CSF pathway, Session 5).", "", "CSF pathway.", "", "")
cur("Interpeduncular fossa", [3], "Interpeduncular region: lateral oculomotor nerves + apex of uncus; anterior dorsum sellae + Liliequist membrane + pituitary stalk; superior tuber cinereum + mammillary bodies; posterior cerebral peduncles; inferior prepontine cistern.",
    "", "", "", "Operative domain: access to the interpeduncular fossa (Session 3).")
cur("Tonsil of cerebellum", [5], "Cerebellar tonsil at the foramen magnum (Session 5: cerebellum + fourth ventricle).", "", "", "", "")
cur("Flocculus", [6], "Flocculus at the CPA / Luschka region (Session 6 CPA anatomy).", "CPA boundaries and VII/VIII arrangement (Session 6).", "", "", "")
cur("Facial nerve (VII)", [6], "Facial nerve of the CPA / IAC complex (Session 6: cranial-nerve arrangement in the CPA and IAC fundus).", "AICA loop relation in the CPA (Session 6).", "Facial movement.", "", "Retrosigmoid corridor structures at risk: VII/VIII, AICA, sigmoid sinus (taxonomy).")
cur("Vestibular nerve", [6], "Vestibulocochlear (VIII) component of the CPA / IAC complex (Session 6).", "IAC fundus arrangement (Session 6 supplement).", "Hearing / balance.", "", "Retrosigmoid corridor structures at risk: VII/VIII, AICA, sigmoid sinus (taxonomy).")
cur("Oculomotor nerve (III)", [3, 5], "Oculomotor nerve bounding the interpeduncular region laterally (with the apex of the uncus, Session 3).", "Cranial-nerve exit mapping (Session 5).", "Eye movement / pupil.", "", "")
cur("Optic nerve (II)", [3], "Optic nerve of the chiasmatic cistern region (Session 3).", "", "Vision.", "", "")
cur("Trigeminal nerve (V)", [5, 6], "Trigeminal nerve of the posterior fossa / CPA region (Sessions 5–6).", "CPA region anatomy (Session 6).", "Facial sensation / mastication.", "", "")
cur("Falx cerebri", [4], "Falx of the medial hemispheric surface layers (Session 4).", "Interhemispheric corridor: falx → ACA, corpus callosum (taxonomy).", "", "", "Interhemispheric structures at risk: bridging veins, SSS (taxonomy).")
cur("Tentorium cerebelli", [5], "Tentorium separating the posterior fossa (Session 5).", "Deep temporal drainage via tentorial venous channels (Session 3).", "", "", "")
cur("Choroid plexus", [3], "Choroid plexus of the ventricular group; superior/inferior choroidal veins drain the ventricular CSF system (Session 3).", "Choroidal fissure dissection risks the choroidal vessels (Session 2).", "CSF production.", "", "")
cur("Septum pellucidum", [1], "Septal wall of the frontal horn; anterior septal veins drain the frontal ventricular region (Session 3).", "", "", "Foramen of Monro surgery risks the thalamostriate and septal veins (Session 2).", "")
cur("Arcuate fasciculus", [2], "White-matter association tract (Session 2 white-matter systems).", "", "Language network connection (frontal–temporal).", "", "")
cur("Corticospinal tract", [2], "Corticospinal projection tract through the internal capsule (Session 2 fiber organization).", "Posterior limb of the internal capsule: thalamus ↔ posterior lentiform.", "Voluntary motor output.", "Posterior insula surgery threatens the corticospinal tract / internal capsule.", "")
cur("Inferior fronto-occipital fasciculus", [2], "IFOF — white-matter association tract (Session 2 white-matter systems).", "", "", "", "")
cur("Uncinate fasciculus", [1, 2], "The limen insulae is formed by the uncinate fasciculus covered by gray matter (Session 1).", "The limen insulae forms the transition between the carotid cistern and the sylvian fissure.", "", "The insular pole differs from the limen insulae (misconception point).", "")
cur("Lat Fis-ant-Horizont", [1], "Anterior horizontal ramus of the lateral (sylvian) fissure.", "Divides the inferior frontal gyrus; the sylvian trifurcation corresponds deep to the pars triangularis apex to the anterior limiting sulcus of the insula.", "", "The pterion overlies the sylvian trifurcation / anterior limit of the insula.", "")
cur("Lat Fis-ant-Vertical", [1], "Anterior ascending ramus of the lateral (sylvian) fissure.", "Divides the inferior frontal gyrus together with the anterior horizontal ramus.", "", "", "")
cur("Lat Fis-post", [1], "Posterior ramus of the lateral (sylvian) fissure.", "The supramarginal gyrus wraps around the posterior ramus. The posterior ramus is not equivalent to the superior temporal sulcus (misconception point).", "", "", "")
cur("Intraparietal sulcus", [1, 2], "Intraparietal sulcus of the parietal lobe.", "Overlies the roof of the atrium and the occipital horn.", "", "Intraparietal sulcus ← roof of the atrium (memory layer).", "Ventricular access landmark (abstraction table).")
cur("Olfactory sulcus", [3], "Olfactory sulcus/tract dividing the basal frontal lobe: medially gyrus rectus, laterally the orbital surface (Session 3).", "Anterior boundary of the APS: olfactory striae.", "", "Landmark for tracing the ICA bifurcation via the olfactory tract (APS surgical significance).", "")
cur("Straight gyrus (Gyrus rectus)", [3], "Gyrus rectus medial to the olfactory sulcus on the basal frontal surface (Session 3).", "", "", "", "")
cur("Orbital gyri", [3], "Orbital gyri arranged around the H-shaped orbital sulcus: anterior, medial, posterior, lateral quadrants (Session 3).", "Posteromedial orbital lobule = fusion of medial + posterior gyri.", "", "", "")
cur("Medial occipitotemporal gyrus (Parahippocampal)", [3, 4], "Parahippocampal gyrus medial to the collateral sulcus (allocortical, Session 3); medial temporal lobe anatomy (Session 4).", "Collateral sulcus separates fusiform (lateral, mesocortical) and parahippocampal (medial, allocortical) gyri.", "Limbic / memory.", "", "")
cur("Lateral occipitotemporal gyrus", [3], "Fusiform (occipitotemporal) gyrus lateral to the collateral sulcus (mesocortical, Session 3).", "Basal sequence: inferior temporal → occipitotemporal sulcus → fusiform → collateral sulcus → parahippocampal.", "", "", "")

# Lesson mapping by category/keywords for auto entries + related lesson links
CAT_LESSONS = {
    "cortex": [1], "ventricles": [1, 2], "deep_grey": [2], "white_matter": [2],
    "diencephalon": [2], "tracts": [2], "arteries": [3, 4, 5, 6],
    "veins_sinuses": [3, 4, 5], "brainstem": [5], "cerebellum": [5, 6],
    "cranial_nerves": [5, 6], "meninges_dura": [4, 5],
}
def lessons_for(node):
    lab = node["label"].lower()
    ls = set(CAT_LESSONS.get(node["category"], []))
    if any(k in lab for k in ["insul", "sylvian", "lat fis", "central sulcus", "precentral", "postcentral"]):
        ls.add(1)
    if any(k in lab for k in ["capsule", "thalam", "caudate", "putamen", "pallidus", "callosum", "fornix", "optic radiation", "hippocampus"]):
        ls.add(2)
    if any(k in lab for k in ["middle cerebral", "internal carotid", "sylvian vein", "perforated"]):
        ls.add(3)
    if any(k in lab for k in ["cingulate", "precuneus", "calcarine", "cuneus", "rosenthal", "anterior cerebral"]):
        ls.add(4)
    if any(k in lab for k in ["cerebell", "pons", "medulla", "midbrain", "vertebral", "basilar", "fourth ventricle", "tonsil"]):
        ls.add(5)
    if any(k in lab for k in ["vestibular", "facial", "flocculus", "inferior cerebellar"]):
        ls.add(6)
    return sorted(ls)

# Auto definition: first lesson sentence mentioning a distinctive label word
STOP = {"left", "right", "part", "gyrus", "sulcus", "nucleus", "nerve", "artery", "vein", "sinus", "tract", "lobe"}
def auto_definition(node):
    lab = node["label"]
    words = [w for w in re.findall(r"[A-Za-z]{5,}", lab) if w.lower() not in STOP]
    if not words:
        return ""
    for sess in lessons_for(node):
        for s in LESSON_SENTS.get(sess, []):
            low = s.lower()
            if all(w.lower() in low for w in words[:2]):
                return s[:280]
    return ""

content = {}
stats = {"full": 0, "auto": 0, "empty": 0, "core_full": 0, "core_auto": 0, "core_empty": 0}
for n in MANIFEST["nodes"]:
    lab = n["label"]
    if lab in C:
        e = dict(C[lab])
        kind = "full"
    else:
        d = auto_definition(n)
        e = {"lessons": lessons_for(n), "definition": d, "relations": "", "function": "",
             "clinical_pearl": "", "surgical_note": ""}
        kind = "auto" if d else "empty"
    e["label"] = lab
    e["category"] = n["category"]
    content[str(n["id"])] = e
    stats[kind] += 1
    if n.get("core"):
        stats[f"core_{kind}"] += 1

out = {"meta": {"source": "brain-anatomy-1..6 lessons + taxonomy", "structures": len(content), "stats": stats},
       "byId": content}
dest = f"{APP}/public/data/structures-content.json"
os.makedirs(os.path.dirname(dest), exist_ok=True)
json.dump(out, open(dest, "w"), ensure_ascii=False, indent=1)
print("wrote", dest)
print(json.dumps(stats, indent=1))
print("curated labels:", len(C))
