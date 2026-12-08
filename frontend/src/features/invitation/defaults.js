// Foto contoh abstrak (bukan foto orang) dipakai bila admin belum mengunggah foto sendiri
import imgSlide1 from './img/slide1.jpg'
import imgSlide2 from './img/slide2.jpg'
import imgSlide3 from './img/slide3.jpg'
import imgBride from './img/bride.jpg'
import imgGroom from './img/groom.jpg'
import { cdn } from '../../shared/media.js'

export const aDEF_SLIDES = [imgSlide1, imgSlide2, imgSlide3]
export const vDEF_PORTRAIT = { BRIDE: imgBride, GROOM: imgGroom }

export const coverSlides = (vCfg) => (vCfg.CoverUrls?.length ? vCfg.CoverUrls.map((s) => cdn(s, 1080)) : aDEF_SLIDES)
export const bgSlides = (vCfg) => (vCfg.BgUrls?.length ? vCfg.BgUrls.map((s) => cdn(s, 1080)) : coverSlides(vCfg))
